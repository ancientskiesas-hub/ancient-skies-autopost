"""Edit videos that are already on YouTube (descriptions, chapters) and pull their auto captions.

Push queue/updates/<name>.json, one request per file:
  {"video_id": "abc123", "description": "full new description"}   -> replaces the YouTube description
  {"video_id": "abc123", "captions": true}                         -> saves YouTube's captions to
                                                                      queue/updates/captions/<video_id>.srt
Finished requests move to queue/updates/done/<name>.json with a "result" field.
Uses the same YouTube connection as the upload queue (youtube.force-ssl scope).
"""
import json, os, pathlib, sys
import requests

UP = pathlib.Path("queue/updates")
DONE = UP / "done"
CAPS = UP / "captions"
API = "https://www.googleapis.com/youtube/v3"


def token():
    r = requests.post("https://oauth2.googleapis.com/token", data={
        "grant_type": "refresh_token", "refresh_token": os.environ["YT_REFRESH_TOKEN"],
        "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"]}, timeout=30)
    if not r.ok:
        sys.exit(f"YouTube token refresh failed: {r.status_code} {r.text[:300]}")
    return r.json()["access_token"]


def set_description(h, vid, desc):
    r = requests.get(f"{API}/videos", params={"part": "snippet", "id": vid}, headers=h, timeout=30)
    r.raise_for_status()
    items = r.json().get("items", [])
    if not items:
        return f"video {vid} not found on this channel"
    sn = items[0]["snippet"]
    body = {"id": vid, "snippet": {"title": sn["title"], "categoryId": sn["categoryId"], "description": desc[:5000],
                                    "tags": sn.get("tags", []), "defaultLanguage": sn.get("defaultLanguage", "en")}}
    if not sn.get("defaultLanguage"):
        body["snippet"].pop("defaultLanguage")
    u = requests.put(f"{API}/videos", params={"part": "snippet"}, headers={**h, "Content-Type": "application/json"}, json=body, timeout=30)
    return "description updated" if u.ok else f"update failed: {u.status_code} {u.text[:300]}"


def get_captions(h, vid):
    r = requests.get(f"{API}/captions", params={"part": "snippet", "videoId": vid}, headers=h, timeout=30)
    if not r.ok:
        return f"caption list failed: {r.status_code} {r.text[:300]}"
    tracks = r.json().get("items", [])
    if not tracks:
        return "no caption tracks yet"
    tracks.sort(key=lambda t: (t["snippet"].get("language", "") != "en", t["snippet"].get("trackKind") != "asr"))
    d = requests.get(f"{API}/captions/{tracks[0]['id']}", params={"tfmt": "srt"}, headers=h, timeout=60)
    if not d.ok:
        return f"caption download failed: {d.status_code} {d.text[:300]}"
    CAPS.mkdir(parents=True, exist_ok=True)
    (CAPS / f"{vid}.srt").write_bytes(d.content)
    return f"captions saved ({tracks[0]['snippet'].get('trackKind')}, {tracks[0]['snippet'].get('language')})"


def main():
    reqs = sorted(p for p in UP.glob("*.json"))
    if not reqs:
        print("nothing to do"); return
    h = {"Authorization": f"Bearer {token()}"}
    DONE.mkdir(parents=True, exist_ok=True)
    for p in reqs:
        spec = json.loads(p.read_text())
        vid = spec["video_id"]
        res = []
        try:
            if spec.get("captions"):
                res.append(get_captions(h, vid))
            if spec.get("description"):
                res.append(set_description(h, vid, spec["description"]))
        except Exception as e:  # keep going with the other requests
            res.append(f"error: {e}")
        spec["result"] = "; ".join(res)
        print(p.name, "->", spec["result"])
        (DONE / p.name).write_text(json.dumps(spec, indent=1, ensure_ascii=False))
        p.unlink()


if __name__ == "__main__":
    main()
