"""Ancient Skies upload queue: posts approved videos to YouTube, Facebook and Instagram.

Each approved video lives in queue/approved/<id>/ with a meta.json:
  {
    "kind": "short" | "long",
    "post_at": "2026-12-08T18:00:00Z",       # when it should go public (UTC)
    "title": "...", "description": "...", "tags": ["space", ...],
    "reel_caption": "...",                    # Facebook + Instagram caption (Shorts)
    "platforms": ["youtube", "facebook", "instagram"],
    "video": "video.mp4",                     # file in this folder (Shorts, under 100 MB)
    "release_asset": {"tag": "long-...", "name": "video.mp4"},   # big long-form files live in a GitHub Release
    "thumbnail": "thumbnail.jpg"              # optional: YouTube thumbnail, Facebook thumbnail, Instagram Reel cover
  }
Progress is saved to uploaded.json after every platform, so nothing ever posts twice.
When everything is done the folder moves to queue/posted/.

YouTube timing (YT_MODE secret/variable):
  "at_time"   (default) upload when post_at arrives. Use this until Google approves the API audit,
              because unaudited apps can only upload private videos and can't schedule.
  "schedule"  upload as soon as it's approved, private with publishAt = post_at, so YouTube
              releases it on time and the whole queue shows in YouTube Studio.
"""
import json, os, pathlib, shutil, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from datetime import datetime, timezone

import requests

GRAPH = "https://graph.facebook.com/v21.0"
GRAPH_VIDEO = "https://graph-video.facebook.com/v21.0"
REPO = os.environ.get("GITHUB_REPOSITORY", "")
ROOT = pathlib.Path("queue/approved")
POSTED = pathlib.Path("queue/posted")
YT_MODE = (os.environ.get("YT_MODE") or "at_time").strip()
CHUNK = 64 * 1024 * 1024


def check(r, what):
    if not r.ok:
        raise RuntimeError(f"{what} failed: {r.status_code} {r.text[:500]}")
    return r.json() if r.content else {}


def now():
    return datetime.now(timezone.utc)


def due(spec, slack_min=10):
    if not spec.get("post_at"):
        return True
    t = datetime.fromisoformat(spec["post_at"].replace("Z", "+00:00"))
    return (t - now()).total_seconds() <= slack_min * 60


def video_path(folder, spec):
    """Shorts sit in the folder; long-form videos are downloaded from their GitHub Release."""
    if spec.get("video") and (folder / spec["video"]).exists():
        return folder / spec["video"]
    pb = spec.get("parts_branch")
    if pb:
        # Big long-form files arrive as <100 MB pieces on their own branch (deleted after posting).
        out = pathlib.Path("/tmp") / f"{folder.name}.mp4"
        if not out.exists():
            r = subprocess.run(["git", "fetch", "-q", "--depth=1", "origin", pb], capture_output=True, text=True)
            if r.returncode:
                raise RuntimeError(f"couldn't fetch {pb}: {r.stderr[:300]}")
            names = sorted(subprocess.run(["git", "ls-tree", "--name-only", "FETCH_HEAD", "parts/"],
                                          capture_output=True, text=True).stdout.split())
            with open(out, "wb") as w:
                for n in names:
                    w.write(subprocess.run(["git", "show", f"FETCH_HEAD:{n}"], capture_output=True).stdout)
            import hashlib
            h = hashlib.sha256(out.read_bytes()).hexdigest()
            if spec.get("sha256") and h != spec["sha256"]:
                out.unlink()
                raise RuntimeError("rebuilt video doesn't match its checksum")
        return out
    ra = spec.get("release_asset")
    if not ra:
        raise RuntimeError("no video file, parts_branch or release_asset in meta.json")
    out = pathlib.Path("/tmp") / f"{folder.name}-{ra['name']}"
    if not out.exists():
        r = subprocess.run(["gh", "release", "download", ra["tag"], "--repo", REPO, "--pattern", ra["name"],
                            "--output", str(out), "--clobber"], capture_output=True, text=True)
        if r.returncode:
            raise RuntimeError(f"couldn't download release asset {ra}: {r.stderr[:300]}")
    return out


# ---------------- YouTube ----------------
def yt_token():
    r = check(requests.post("https://oauth2.googleapis.com/token", data={
        "grant_type": "refresh_token", "refresh_token": os.environ["YT_REFRESH_TOKEN"],
        "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"]}, timeout=30),
        "YouTube token refresh (if it expired, run the Connect YouTube action)")
    return r["access_token"]


def yt_thumbnail(tok, vid, path):
    """Set the custom thumbnail AFTER YouTube finishes processing the video.
    A thumbnail set while the video is still processing is accepted (HTTP 200) but can be
    replaced by YouTube's auto-picked frame when processing ends, which is what happened
    to 'The Closest Black Hole' Short on Dec 4, 2026. So: wait, set it, then set it again."""
    data = path.read_bytes()
    def put():
        r = requests.post(f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}",
                          headers={"Authorization": f"Bearer {tok}", "Content-Type": "image/jpeg"}, data=data, timeout=120)
        return r
    for _ in range(40):  # up to ~10 minutes
        r = requests.get("https://www.googleapis.com/youtube/v3/videos", params={"part": "processingDetails,status", "id": vid},
                         headers={"Authorization": f"Bearer {tok}"}, timeout=30)
        items = r.json().get("items", []) if r.ok else []
        st = items[0].get("processingDetails", {}).get("processingStatus") if items else None
        if st in ("succeeded", "failed", "terminated"):
            break
        time.sleep(15)
    r = put()
    print(f"  thumbnail (after processing: {st}): {'set' if r.ok else 'not set (' + r.text[:200] + ')'}")
    time.sleep(30)
    r2 = put()  # second pass in case the first raced YouTube's own thumbnail step
    print(f"  thumbnail re-applied: {'ok' if r2.ok else r2.text[:200]}")


def post_youtube(folder, spec):
    tok = yt_token()
    status = {"privacyStatus": "public", "selfDeclaredMadeForKids": False}
    if YT_MODE == "schedule" and spec.get("post_at") and not due(spec, 0):
        status = {"privacyStatus": "private", "publishAt": spec["post_at"], "selfDeclaredMadeForKids": False}
    meta = {"snippet": {"title": spec["title"][:100], "description": spec.get("description", "")[:5000],
                        "tags": spec.get("tags", []), "categoryId": "28"},  # Science & Technology
            "status": status}
    path = video_path(folder, spec)
    size = path.stat().st_size
    init = requests.post(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8",
                 "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)},
        data=json.dumps(meta), timeout=60)
    check(init, "YouTube upload start")
    loc, sent, v = init.headers["Location"], 0, None
    with open(path, "rb") as f:  # chunked, so 1-2 GB long-form files upload fine
        while sent < size:
            chunk = f.read(CHUNK)
            end = sent + len(chunk) - 1
            for attempt in range(5):
                try:
                    r = requests.put(loc, data=chunk, timeout=900, headers={
                        "Authorization": f"Bearer {tok}", "Content-Type": "video/mp4",
                        "Content-Range": f"bytes {sent}-{end}/{size}"})
                    break
                except requests.RequestException:
                    time.sleep(10 * (attempt + 1))
            else:
                raise RuntimeError("YouTube upload kept failing")
            if r.status_code in (200, 201):
                v = r.json()
                break
            if r.status_code != 308:
                check(r, "YouTube upload")
            rng = r.headers.get("Range")
            sent = int(rng.split("-")[1]) + 1 if rng else 0
            f.seek(sent)
            print(f"  YouTube: {sent * 100 // size}%")
    if not v:
        raise RuntimeError("YouTube upload ended without a video id")
    vid = v["id"]
    thumb = spec.get("thumbnail")
    if thumb and (folder / thumb).exists():
        yt_thumbnail(tok, vid, folder / thumb)
    got = v.get("status", {})
    note = ""
    if got.get("privacyStatus") == "private" and not got.get("publishAt"):
        note = " (Google keeps uploads from unaudited apps private: switch it to Public in YouTube Studio)"
    print(f"{folder.name}: YouTube video https://youtu.be/{vid} is {got.get('privacyStatus')}"
          + (f", goes public {got['publishAt']}" if got.get("publishAt") else "") + note)
    return vid


# ---------------- Facebook Page video (direct upload, no public URL needed) ----------------
def post_facebook(folder, spec):
    token, page = os.environ["FB_PAGE_TOKEN"], os.environ["FB_PAGE_ID"]
    path = video_path(folder, spec)
    cap = spec.get("reel_caption") or spec.get("description", "")
    with open(path, "rb") as f:
        r = requests.post(f"{GRAPH_VIDEO}/{page}/videos", data={
            "description": cap, "title": spec["title"][:100], "access_token": token},
            files={"source": (path.name, f, "video/mp4")}, timeout=1800)
    fid = check(r, "Facebook video").get("id")
    thumb = spec.get("thumbnail")
    if fid and thumb and (folder / thumb).exists():
        with open(folder / thumb, "rb") as t:
            tr = requests.post(f"{GRAPH}/{fid}/thumbnails", data={"is_preferred": "true", "access_token": token},
                               files={"source": ("thumbnail.jpg", t, "image/jpeg")}, timeout=120)
        print(f"  facebook thumbnail: {'set' if tr.ok else 'not set (' + tr.text[:200] + ')'}")
    return fid


# ---------------- Instagram Reel (resumable upload, no public URL needed) ----------------
def ig_existing(caption, token, ig):
    key = caption.strip()[:80]
    r = requests.get(f"{GRAPH}/{ig}/media", params={"fields": "id,caption", "limit": 25, "access_token": token}, timeout=60)
    for m in (r.json().get("data", []) if r.ok else []):
        if (m.get("caption") or "").strip()[:80] == key:
            return m["id"]
    return None


def ig_cover(folder, spec):
    """Reel cover = our thumbnail, served from the public repo (the folder is on main while it posts)."""
    thumb = spec.get("thumbnail")
    repo = os.environ.get("GITHUB_REPOSITORY", "ancientskiesas-hub/ancient-skies-autopost")
    if thumb and (folder / thumb).exists():
        rel = (folder / thumb).as_posix().split("queue/", 1)[-1]
        return {"cover_url": f"https://raw.githubusercontent.com/{repo}/main/queue/{rel}"}
    return {}


def post_instagram(folder, spec):
    token, ig = os.environ["FB_PAGE_TOKEN"], os.environ["IG_USER_ID"]
    cap = spec["reel_caption"]
    if (e := ig_existing(cap, token, ig)):
        print(f"{folder.name}: Reel already on Instagram ({e})")
        return e
    path = video_path(folder, spec)
    base = {"media_type": "REELS", "caption": cap, "share_to_feed": "true", "access_token": token,
            **ig_cover(folder, spec)}
    c = check(requests.post(f"{GRAPH}/{ig}/media", data={**base, "upload_type": "resumable"}, timeout=60),
              "IG reel container")
    data = path.read_bytes()
    try:
        check(requests.post(f"https://rupload.facebook.com/ig-api-upload/v21.0/{c['id']}", data=data, timeout=900,
                            headers={"Authorization": f"OAuth {token}", "offset": "0", "file_size": str(len(data))}),
              "IG reel upload")
    except RuntimeError as e:
        # Dec 18, 2026: direct uploads of full-size Shorts (48-98 MB) started failing with a non-retriable
        # ProcessingFailedError. Fall back to letting Instagram fetch the file from the public repo
        # (the folder is on main while it posts; GitHub serves files under 100 MB).
        repo = os.environ.get("GITHUB_REPOSITORY", "ancientskiesas-hub/ancient-skies-autopost")
        if "queue/" not in path.as_posix():
            raise
        url = f"https://raw.githubusercontent.com/{repo}/main/queue/{path.as_posix().split('queue/', 1)[-1]}"
        print(f"{folder.name}: direct Instagram upload failed ({e}); retrying with video_url")
        c = check(requests.post(f"{GRAPH}/{ig}/media", data={**base, "video_url": url}, timeout=120),
                  "IG reel container (video_url)")
    for _ in range(60):
        s = check(requests.get(f"{GRAPH}/{c['id']}", params={"fields": "status_code,status", "access_token": token},
                               timeout=30), "IG reel status")
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram couldn't process the video: {s}")
        time.sleep(10)
    try:
        return check(requests.post(f"{GRAPH}/{ig}/media_publish", data={"creation_id": c["id"], "access_token": token},
                                   timeout=60), "IG reel publish")["id"]
    except RuntimeError:
        time.sleep(20)  # Instagram sometimes reports an error but publishes anyway
        if (e := ig_existing(cap, token, ig)):
            return e
        raise


def post_tiktok(folder, spec):
    import tiktok
    return tiktok.post(folder, spec, video_path)


PLATFORMS = {"youtube": post_youtube, "facebook": post_facebook, "instagram": post_instagram, "tiktok": post_tiktok}
NEEDS = {"youtube": ["YT_REFRESH_TOKEN", "YT_CLIENT_ID", "YT_CLIENT_SECRET"],
         "facebook": ["FB_PAGE_TOKEN", "FB_PAGE_ID"], "instagram": ["FB_PAGE_TOKEN", "IG_USER_ID"],
         "tiktok": ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REFRESH_TOKEN"]}
# Shorts also go to TikTok once it's connected (repo variable TIKTOK_SHORTS=off turns this off).
TIKTOK_AUTO = all(os.environ.get(k) for k in NEEDS["tiktok"]) and (os.environ.get("TIKTOK_SHORTS") or "on").strip() != "off"


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True)


def save(label):
    if not os.environ.get("GITHUB_ACTIONS"):
        return
    git("config", "user.name", "ancient-skies-uploader"); git("config", "user.email", "uploader@users.noreply.github.com")
    git("add", "-A", "queue")
    if git("diff", "--cached", "--quiet").returncode == 0:
        return
    git("commit", "-m", f"Upload: {label}")
    for _ in range(6):
        git("pull", "--rebase", "-q", "origin", "main")
        if git("push", "-q", "origin", "HEAD:main").returncode == 0:
            return
        time.sleep(5)


def main():
    failures = 0
    folders = [p for p in ROOT.glob("*") if (p / "meta.json").exists()]
    folders.sort(key=lambda p: json.loads((p / "meta.json").read_text()).get("post_at", ""))
    for folder in folders:
        spec = json.loads((folder / "meta.json").read_text())
        done_f = folder / "uploaded.json"
        done = json.loads(done_f.read_text()) if done_f.exists() else {}
        wanted = list(spec.get("platforms", ["youtube", "facebook", "instagram"] if spec.get("kind") == "short" else ["youtube"]))
        if TIKTOK_AUTO and spec.get("kind") == "short" and "tiktok" not in wanted and not spec.get("no_tiktok"):
            wanted.append("tiktok")
        for name in wanted:
            if name in done or name not in PLATFORMS:
                continue
            missing = [k for k in NEEDS[name] if not os.environ.get(k)]
            if missing:
                print(f"{folder.name}: skipping {name}, not connected yet (missing {', '.join(missing)})")
                continue
            early_ok = name == "youtube" and YT_MODE == "schedule"
            if not early_ok and not due(spec):
                print(f"{folder.name}: {name} waits until {spec['post_at']}")
                continue
            try:
                done[name] = PLATFORMS[name](folder, spec)
                print(f"{folder.name}: {name} done ({done[name]})")
            except Exception as e:
                failures += 1
                print(f"{folder.name}: {name} FAILED - {e}", file=sys.stderr)
            done_f.write_text(json.dumps(done, indent=2))
            save(f"{folder.name} {name}")
        if all(n in done for n in wanted):
            POSTED.mkdir(parents=True, exist_ok=True)
            if spec.get("parts_branch"):
                git("push", "-q", "origin", "--delete", spec["parts_branch"])  # free the space
            for big in folder.glob("*.mp4"):
                big.unlink()  # keep the repo small once it's posted
            shutil.move(str(folder), str(POSTED / folder.name))
            save(f"{folder.name} posted")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
