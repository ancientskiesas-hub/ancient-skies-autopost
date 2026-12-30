"""Cross-post Ancient Skies X news posts to Facebook and Instagram (Matthew, Dec 18, 2026).

Runs after every X poster run. For each post in x/posted/ that went up on X after
x/meta_config.json "since" and isn't on Facebook/Instagram yet:
  - Facebook Page: the branded 16:9 card (tools/x_cards.py) as a photo post, or the clip as a video.
    No links and no source comment (Facebook limits link posts on his Page).
  - Instagram: the branded 4:5 carousel (hook, details, one more thing, your turn), or the clip as a Reel.
Caption = the X post text. Instagram also gets a few hashtags.

Uses the same secrets as the Shorts uploader: FB_PAGE_TOKEN, FB_PAGE_ID, IG_USER_ID.
Results go into posted.json ("facebook", "instagram", "meta_errors", "meta_tries"); up to 3 tries per post.
Instagram fetches the carousel images from the public repo, so the cards are committed and pushed first.
"""
import datetime as dt, json, os, pathlib, random, subprocess, sys, time

import requests

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import x_cards  # noqa: E402

GRAPH = "https://graph.facebook.com/v21.0"
GRAPH_VIDEO = "https://graph-video.facebook.com/v21.0"
ROOT = pathlib.Path("x")
CONFIG = ROOT / "meta_config.json"
REPO = os.environ.get("GITHUB_REPOSITORY", "ancientskiesas-hub/ancient-skies-autopost")
MAX_PER_RUN = 2
STATE = ROOT / "meta_state.json"
CT = __import__("zoneinfo").ZoneInfo("America/Chicago")
MAX_TRIES = 3

cfg = json.loads(CONFIG.read_text()) if CONFIG.exists() else {}
if not cfg.get("enabled", True):
    sys.exit("Facebook/Instagram cross-posting is switched off in x/meta_config.json.")
TOKEN, PAGE, IG = (os.environ.get(k) for k in ("FB_PAGE_TOKEN", "FB_PAGE_ID", "IG_USER_ID"))
if not (TOKEN and PAGE and IG):
    sys.exit("Missing FB_PAGE_TOKEN / FB_PAGE_ID / IG_USER_ID secrets.")
SINCE = dt.datetime.fromisoformat(cfg.get("since", "2099-01-01T00:00:00+00:00").replace("Z", "+00:00"))
WANT = {"facebook": cfg.get("facebook", True), "instagram": cfg.get("instagram", True)}
IG_TAGS = cfg.get("instagram_hashtags", "#space #astronomy #spacenews")
# Matthew, Dec 18, 2026: news Reels about 1 a day. Clip posts beyond that get the card/carousel
# built from a frame of the clip instead of a video.
REELS_PER_DAY = int(cfg.get("reels_per_day", 1))
mstate = json.loads(STATE.read_text()) if STATE.exists() else {"reels": []}


def reels_today():
    today = dt.datetime.now(CT).date()
    return sum(1 for t in mstate["reels"] if dt.datetime.fromisoformat(t).astimezone(CT).date() == today)


def frame_of(video, out):
    import imageio_ffmpeg
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    for ts in ("2", "0"):
        subprocess.run([exe, "-y", "-ss", ts, "-i", str(video), "-frames:v", "1", "-q:v", "2", str(out)],
                       capture_output=True)
        if out.exists() and out.stat().st_size > 0:
            return True
    return False


def check(r, what):
    if not r.ok:
        raise RuntimeError(f"{what} failed: {r.status_code} {r.text[:400]}")
    return r.json() if r.content else {}


def git(*a):
    return subprocess.run(["git", *a], check=True, capture_output=True, text=True).stdout.strip()


def push(msg):
    git("add", "-A", "x")
    if subprocess.run(["git", "diff", "--cached", "--quiet"]).returncode == 0:
        return
    git("commit", "-q", "-m", msg)
    for _ in range(5):
        try:
            git("pull", "--rebase", "-q", "origin", "main")
            git("push", "-q", "origin", "HEAD:main")
            return
        except subprocess.CalledProcessError:
            time.sleep(5)
    raise RuntimeError("couldn't push the card images")


def replacements():
    """posted.json "meta_replace": ["facebook", "instagram"] -> delete those cross-posts so this run posts them again
    (used when a post was fixed after it went out, e.g. an image added; Matthew, Dec 18, 2026)."""
    for pj in sorted((ROOT / "posted").glob("*/posted.json")):
        rec = json.loads(pj.read_text())
        plats = rec.get("meta_replace")
        if not plats:
            continue
        for plat in list(plats):
            pid = rec.get(plat)
            if pid:
                try:
                    check(requests.delete(f"{GRAPH}/{pid}", params={"access_token": TOKEN}, timeout=60), f"delete {plat}")
                    print(f"{pj.parent.name}: deleted old {plat} {pid}")
                except Exception as e:
                    rec.setdefault("meta_delete_errors", {})[plat] = f"{pid}: {str(e)[:300]}"
                    print(f"{pj.parent.name}: couldn't delete {plat} {pid}: {e}")
                rec.setdefault("replaced", {})[plat] = pid
            rec.pop(plat, None)
        rec.pop("meta_replace", None)
        rec["meta_tries"] = 0
        rec.pop("meta_errors", None)
        pj.write_text(json.dumps(rec, indent=1))


def todo():
    out = []
    for pj in sorted((ROOT / "posted").glob("*/posted.json")):
        rec = json.loads(pj.read_text())
        try:
            when = dt.datetime.fromisoformat(rec["posted_at"].replace("Z", "+00:00"))
        except Exception:
            continue
        if when < SINCE or rec.get("meta_tries", 0) >= MAX_TRIES:
            continue
        need = [p for p in ("facebook", "instagram") if WANT[p] and not rec.get(p)]
        if need:
            out.append((pj.parent, rec, need))
    return out[:MAX_PER_RUN]


def media_of(folder, post, rec):
    """'video' if this clip post gets a Reel/video (decided once per post, then kept), else 'cards'."""
    if not (post.get("video") and (folder / post["video"]).exists()):
        return "cards", None
    if "meta_kind" not in rec:
        rec["meta_kind"] = "video" if reels_today() < REELS_PER_DAY else "cards"
        if rec["meta_kind"] == "video":
            mstate["reels"] = [t for t in mstate["reels"]
                               if dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(t) < dt.timedelta(days=3)]
            mstate["reels"].append(dt.datetime.now(dt.timezone.utc).isoformat())
            STATE.write_text(json.dumps(mstate, indent=1))
    if rec["meta_kind"] == "video":
        return "video", folder / post["video"]
    if not post.get("card_image") and frame_of(folder / post["video"], folder / "card_frame.jpg"):
        post["card_image"] = "card_frame.jpg"
        (folder / "post.json").write_text(json.dumps(post, indent=1, ensure_ascii=False))
    return "cards", None


# ---------------------------------------------------------------- Facebook
def fb_photo(folder, caption):
    with open(folder / "fb_card.jpg", "rb") as f:
        r = requests.post(f"{GRAPH}/{PAGE}/photos", data={"message": caption, "access_token": TOKEN},
                          files={"source": ("card.jpg", f, "image/jpeg")}, timeout=300)
    j = check(r, "Facebook photo")
    return j.get("post_id") or j.get("id")


def fb_text(caption):
    """Plain text post (Matthew, Dec 18, 2026: no image -> text post on Facebook, not a text-only card)."""
    r = requests.post(f"{GRAPH}/{PAGE}/feed", data={"message": caption, "access_token": TOKEN}, timeout=120)
    return check(r, "Facebook text post").get("id")


def has_picture(folder, post):
    return any(post.get(k) and (folder / post[k]).exists() for k in ("image", "gif", "video", "card_image"))


def fb_video(path, caption):
    with open(path, "rb") as f:
        r = requests.post(f"{GRAPH_VIDEO}/{PAGE}/videos", data={"description": caption, "access_token": TOKEN},
                          files={"source": (path.name, f, "video/mp4")}, timeout=1800)
    return check(r, "Facebook video").get("id")


def fb_comments(obj_id, texts):
    """Our own comments under our own Facebook post (Matthew, Dec 30, 2026). Returns (ids, error); never raises.
    Needs the pages_manage_engagement permission on the Page token."""
    ids = []
    for t in texts[:3]:
        time.sleep(random.uniform(25, 50))
        try:
            ids.append(check(requests.post(f"{GRAPH}/{obj_id}/comments",
                                           data={"message": t, "access_token": TOKEN}, timeout=60), "Facebook comment")["id"])
        except Exception as e:
            print(f"Facebook comment failed: {e}")
            return ids, str(e)[:300]
    return ids, None


# ---------------------------------------------------------------- Instagram
def ig_existing(caption):
    key = caption.strip()[:80]
    r = requests.get(f"{GRAPH}/{IG}/media", params={"fields": "id,caption", "limit": 25, "access_token": TOKEN},
                     timeout=60)
    for m in (r.json().get("data", []) if r.ok else []):
        if (m.get("caption") or "").strip()[:80] == key:
            return m["id"]
    return None


def ig_wait(cid, what):
    for _ in range(60):
        s = check(requests.get(f"{GRAPH}/{cid}", params={"fields": "status_code,status", "access_token": TOKEN},
                               timeout=30), f"{what} status")
        if s.get("status_code") in ("FINISHED", None):
            return
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram couldn't process the {what}: {s}")
        time.sleep(5)
    raise RuntimeError(f"Instagram {what} still processing after 5 minutes")


def ig_publish(cid, caption):
    try:
        return check(requests.post(f"{GRAPH}/{IG}/media_publish", data={"creation_id": cid, "access_token": TOKEN},
                                   timeout=60), "IG publish")["id"]
    except RuntimeError:
        time.sleep(20)  # Instagram sometimes reports an error but publishes anyway
        if (e := ig_existing(caption)):
            return e
        raise


def ig_carousel(urls, caption):
    if len(urls) == 1:
        c = check(requests.post(f"{GRAPH}/{IG}/media", data={"image_url": urls[0], "caption": caption,
                                                             "access_token": TOKEN}, timeout=60), "IG image")
        ig_wait(c["id"], "image")
        return ig_publish(c["id"], caption)
    kids = []
    for u in urls:
        k = check(requests.post(f"{GRAPH}/{IG}/media", data={"image_url": u, "is_carousel_item": "true",
                                                            "access_token": TOKEN}, timeout=60), "IG carousel item")
        kids.append(k["id"])
    for k in kids:
        ig_wait(k, "carousel item")
    c = check(requests.post(f"{GRAPH}/{IG}/media", data={"media_type": "CAROUSEL", "children": ",".join(kids),
                                                         "caption": caption, "access_token": TOKEN}, timeout=60),
              "IG carousel")
    ig_wait(c["id"], "carousel")
    return ig_publish(c["id"], caption)


def ig_reel(path, caption, cover_url=None):
    data = {"media_type": "REELS", "upload_type": "resumable", "caption": caption, "share_to_feed": "true",
            "access_token": TOKEN}
    if cover_url:
        data["cover_url"] = cover_url
    c = check(requests.post(f"{GRAPH}/{IG}/media", data=data, timeout=60), "IG reel container")
    raw = path.read_bytes()
    check(requests.post(f"https://rupload.facebook.com/ig-api-upload/v21.0/{c['id']}", data=raw, timeout=900,
                        headers={"Authorization": f"OAuth {TOKEN}", "offset": "0", "file_size": str(len(raw))}),
          "IG reel upload")
    ig_wait(c["id"], "reel")
    return ig_publish(c["id"], caption)


# ---------------------------------------------------------------- main
def main():
    replacements()
    items = todo()
    if not items:
        print("Nothing to cross-post.")
        return
    # 1) make the cards and push them, so Instagram can fetch them from the public repo
    built = {}
    for folder, rec, need in items:
        post = json.loads((folder / "post.json").read_text())
        kind, _ = media_of(folder, post, rec)
        (folder / "posted.json").write_text(json.dumps(rec, indent=1))
        if kind == "cards":
            _, ig = x_cards.build(folder)
            built[folder.name] = ig
    push("Facebook/Instagram cards")
    sha = git("rev-parse", "HEAD")
    # 2) post
    for folder, rec, need in items:
        post = json.loads((folder / "post.json").read_text())
        caption = post["text"].strip()
        ig_caption = f"{caption}\n\n{IG_TAGS}".strip() if IG_TAGS else caption
        kind, video = media_of(folder, post, rec)
        rec["meta_tries"] = rec.get("meta_tries", 0) + 1
        errs = rec.get("meta_errors", {})
        for plat in need:
            try:
                if plat == "facebook":
                    if kind == "video":
                        rec["facebook"] = fb_video(video, caption)
                    elif has_picture(folder, post):
                        rec["facebook"] = fb_photo(folder, caption)
                    else:
                        rec["facebook"] = fb_text(caption)
                    if post.get("fb_comments"):
                        # save the post id first, so a crash while commenting can't make the next run post it again
                        (folder / "posted.json").write_text(json.dumps(rec, indent=1))
                        rec["fb_comment_ids"], cerr = fb_comments(rec["facebook"], post["fb_comments"])
                        if cerr:
                            rec["fb_comment_error"] = cerr
                else:
                    if (e := ig_existing(ig_caption)):
                        rec["instagram"] = e
                    elif kind == "video":
                        rec["instagram"] = ig_reel(video, ig_caption)
                    else:
                        base = f"https://raw.githubusercontent.com/{REPO}/{sha}/{folder.as_posix()}"
                        rec["instagram"] = ig_carousel([f"{base}/{n}" for n in built[folder.name]], ig_caption)
                errs.pop(plat, None)
                print(f"{folder.name}: {plat} {rec[plat]}")
            except Exception as e:
                errs[plat] = f"{dt.datetime.now(dt.timezone.utc).isoformat()} {type(e).__name__}: {str(e)[:300]}"
                print(f"{folder.name}: {plat} FAILED (try {rec['meta_tries']}/{MAX_TRIES}): {e}")
        if errs:
            rec["meta_errors"] = errs
        else:
            rec.pop("meta_errors", None)
        (folder / "posted.json").write_text(json.dumps(rec, indent=1))


if __name__ == "__main__":
    main()
