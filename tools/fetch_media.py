"""Space image/sound fetcher for the Ancient Skies video pipeline (runs in GitHub Actions).

Claude sessions can't download from NASA/ESA directly, so they push requests/<id>.json:
  {"urls": ["https://images-assets.nasa.gov/...jpg"],      # direct files (approved space-agency sites only)
   "nasa_search": "Dimorphos", "count": 5}                 # optional: top NASA Image Library results
This script downloads them into media/fetched/<id>/ with an index.json (title, credit, source page),
and the workflow commits the result. Only the space-agency domains below are allowed.
"""
import json, os, pathlib, re, sys, urllib.parse
import requests

ALLOWED = ("nasa.gov", "esa.int", "stsci.edu", "stsci-opo.org", "esawebb.org", "esahubble.org", "jpl.nasa.gov",
           "caltech.edu", "chandra.cfa.harvard.edu", "chandra.harvard.edu", "noirlab.edu", "eso.org", "jaxa.jp", "ligo.org", "gwosc.org",
           "solarsystemscope.com",
           # public-domain U.S. government photos for history posts (Matthew, Dec 18, 2026)
           "af.mil", "army.mil", "navy.mil", "spaceforce.mil", "defense.gov", "dvidshub.net", "archives.gov", "noaa.gov")  # CC BY 4.0 planet texture maps (credit: Solar System Scope)
UA = {"User-Agent": "AncientSkiesMediaFetcher/1.0 (+https://www.ancientskies.org)"}
MAX = 60 * 1024 * 1024


def allowed(url):
    host = (urllib.parse.urlparse(url).hostname or "").lower()
    return urllib.parse.urlparse(url).scheme == "https" and any(host == d or host.endswith("." + d) for d in ALLOWED)


def safe(name):
    return re.sub(r"[^A-Za-z0-9._-]+", "_", name)[:120] or "file"


def download(url, folder):
    if not allowed(url):
        raise RuntimeError("not an approved space-agency site")
    r = requests.get(url, headers=UA, timeout=120, stream=True)
    r.raise_for_status()
    if not allowed(r.url):
        raise RuntimeError("redirected off an approved site")
    name = safe(os.path.basename(urllib.parse.urlparse(r.url).path))
    if "." not in name:
        name += "." + (r.headers.get("content-type", "").split("/")[-1].split(";")[0].replace("jpeg", "jpg") or "bin")
    n = 0
    with open(folder / name, "wb") as f:
        for chunk in r.iter_content(1 << 20):
            n += len(chunk)
            if n > MAX:
                raise RuntimeError("file over 60 MB")
            f.write(chunk)
    return name, n


def nasa_search(q, count):
    j = requests.get("https://images-api.nasa.gov/search", params={"q": q, "media_type": "image"}, headers=UA, timeout=60).json()
    out = []
    for item in j.get("collection", {}).get("items", [])[:count]:
        d = item["data"][0]
        nid = d["nasa_id"]
        hrefs = [x["href"] for x in requests.get(f"https://images-api.nasa.gov/asset/{urllib.parse.quote(nid)}", headers=UA, timeout=60).json()["collection"]["items"]]
        best = next((h for h in hrefs if "~large" in h), None) or next((h for h in hrefs if "~orig" in h), None) or (hrefs[0] if hrefs else None)
        if best:
            out.append({"url": best.replace("http://", "https://"), "title": d.get("title"),
                        "credit": d.get("secondary_creator") or d.get("photographer") or f"NASA ({d.get('center', '')})",
                        "date": (d.get("date_created") or "")[:10], "page": f"https://images.nasa.gov/details/{nid}"})
    return out


def main():
    for req in sorted(pathlib.Path("requests").glob("*.json")):
        rid = safe(req.stem)
        folder = pathlib.Path("media/fetched") / rid
        folder.mkdir(parents=True, exist_ok=True)
        spec = json.loads(req.read_text())
        items = [{"url": u} for u in spec.get("urls", [])]
        if spec.get("nasa_search"):
            try:
                items += nasa_search(spec["nasa_search"], int(spec.get("count", 5)))
            except Exception as e:
                items.append({"search": spec["nasa_search"], "error": str(e)})
        for it in items:
            if "url" not in it:
                continue
            try:
                it["file"], it["bytes"] = download(it["url"], folder)
                print(f"{rid}: {it['file']} ({it['bytes']} bytes)")
            except Exception as e:
                it["error"] = str(e)
                print(f"{rid}: FAILED {it['url']}: {e}", file=sys.stderr)
        (folder / "index.json").write_text(json.dumps(items, indent=2))
        req.unlink()


if __name__ == "__main__":
    main()
