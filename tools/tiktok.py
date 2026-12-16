"""TikTok Content Posting API helpers for the Ancient Skies uploader.

Secrets (repo -> Settings -> Secrets and variables -> Actions):
  TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET   from the TikTok developer app (Sandbox keys while testing)
  TIKTOK_REFRESH_TOKEN                      written by the Connect TikTok workflow; never paste it anywhere
  GH_PAT                                    lets the uploader save TikTok's new refresh token when it rotates

Repo variable TIKTOK_MODE:
  "inbox"  (default) the video lands in the TikTok app's inbox as a draft; Matthew taps Post.
           Works before TikTok's audit, and nothing goes public without him.
  "direct" posts straight to the profile (needs the app to pass TikTok's audit; until then
           TikTok only allows private "Only me" posts).
"""
import json, math, os, pathlib, subprocess, time

import requests

API = "https://open.tiktokapis.com/v2"
AUTH = "https://www.tiktok.com/v2/auth/authorize/"
SCOPES = "user.info.basic,video.publish,video.upload"
REDIRECT = os.environ.get("TIKTOK_REDIRECT") or "https://www.ancientskies.org/tiktok/callback/"
MB = 1024 * 1024


def _check(r, what):
    try:
        j = r.json()
    except Exception:
        j = {}
    err = (j.get("error") or {}) if isinstance(j.get("error"), dict) else {}
    if not r.ok or (err.get("code") and err.get("code") != "ok"):
        raise RuntimeError(f"TikTok {what} failed: {r.status_code} {json.dumps(j)[:500] or r.text[:500]}")
    return j


def exchange_code(code):
    r = requests.post(f"{API}/oauth/token/", data={
        "client_key": os.environ["TIKTOK_CLIENT_KEY"], "client_secret": os.environ["TIKTOK_CLIENT_SECRET"],
        "code": code, "grant_type": "authorization_code", "redirect_uri": REDIRECT},
        headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=30)
    j = r.json() if r.content else {}
    if not r.ok or "access_token" not in j:
        raise RuntimeError(f"code exchange failed: {r.status_code} {str(j)[:300]}")
    return j


def save_refresh_token(tok):
    """TikTok may hand back a new refresh token each time; store it so the next run still works."""
    pat, repo = os.environ.get("GH_PAT"), os.environ.get("GITHUB_REPOSITORY")
    if not (pat and repo):
        print("  tiktok: GH_PAT missing, couldn't save the refreshed token")
        return
    r = subprocess.run(["gh", "secret", "set", "TIKTOK_REFRESH_TOKEN", "--repo", repo],
                       env={**os.environ, "GH_TOKEN": pat}, input=tok, text=True, capture_output=True)
    if r.returncode:
        print(f"  tiktok: couldn't save refreshed token: {r.stderr[:200]}")


def access_token():
    old = os.environ["TIKTOK_REFRESH_TOKEN"]
    r = requests.post(f"{API}/oauth/token/", data={
        "client_key": os.environ["TIKTOK_CLIENT_KEY"], "client_secret": os.environ["TIKTOK_CLIENT_SECRET"],
        "grant_type": "refresh_token", "refresh_token": old},
        headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=30)
    j = r.json() if r.content else {}
    if not r.ok or "access_token" not in j:
        raise RuntimeError(f"token refresh failed ({r.status_code} {str(j)[:200]}). Run Connect TikTok again.")
    if os.environ.get("GITHUB_ACTIONS"):
        print(f"::add-mask::{j['access_token']}")
        if j.get("refresh_token"):
            print(f"::add-mask::{j['refresh_token']}")
    new = j.get("refresh_token")
    if new and new != old:
        save_refresh_token(new)
        os.environ["TIKTOK_REFRESH_TOKEN"] = new
    return j["access_token"]


def _h(tok):
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8"}


def user_info(tok):
    r = requests.get(f"{API}/user/info/", params={"fields": "open_id,display_name,avatar_url"},
                     headers={"Authorization": f"Bearer {tok}"}, timeout=30)
    return _check(r, "user info").get("data", {}).get("user", {})


def creator_info(tok):
    r = requests.post(f"{API}/post/publish/creator_info/query/", headers=_h(tok), json={}, timeout=30)
    return _check(r, "creator info").get("data", {})


def _source(size):
    """Single chunk up to 64 MB; above that, equal 32 MB chunks with the remainder in the last one."""
    if size <= 64 * MB:
        return {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": size, "total_chunk_count": 1}
    chunk = 32 * MB
    return {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": chunk, "total_chunk_count": size // chunk}


def _send_file(url, path, src):
    size, chunk, n = src["video_size"], src["chunk_size"], src["total_chunk_count"]
    with open(path, "rb") as f:
        for i in range(n):
            start = i * chunk
            end = size - 1 if i == n - 1 else start + chunk - 1
            f.seek(start)
            body = f.read(end - start + 1)
            for attempt in range(4):
                r = requests.put(url, data=body, timeout=600, headers={
                    "Content-Type": "video/mp4", "Content-Length": str(len(body)),
                    "Content-Range": f"bytes {start}-{end}/{size}"})
                if r.status_code in (200, 201, 206):
                    break
                time.sleep(5 * (attempt + 1))
            else:
                raise RuntimeError(f"TikTok chunk {i + 1}/{n} failed: {r.status_code} {r.text[:200]}")


def wait_status(tok, publish_id, want=("SEND_TO_USER_INBOX", "PUBLISH_COMPLETE"), timeout_s=900):
    end = time.time() + timeout_s
    last = None
    while time.time() < end:
        r = requests.post(f"{API}/post/publish/status/fetch/", headers=_h(tok), json={"publish_id": publish_id}, timeout=30)
        d = _check(r, "status").get("data", {})
        last = d.get("status")
        if last in want:
            return d
        if last == "FAILED":
            raise RuntimeError(f"TikTok processing failed: {d.get('fail_reason')}")
        time.sleep(10)
    raise RuntimeError(f"TikTok still processing after {timeout_s}s (last status {last})")


def send_to_inbox(path):
    """Upload a video as a draft to the TikTok app's inbox. Returns publish_id."""
    tok = access_token()
    src = _source(pathlib.Path(path).stat().st_size)
    r = requests.post(f"{API}/post/publish/inbox/video/init/", headers=_h(tok), json={"source_info": src}, timeout=60)
    d = _check(r, "inbox init").get("data", {})
    _send_file(d["upload_url"], path, src)
    wait_status(tok, d["publish_id"])
    return d["publish_id"]


def direct_post(path, caption, privacy=None, allow_comments=True, allow_duet=True, allow_stitch=True):
    """Post straight to the profile. Before the audit TikTok only allows SELF_ONLY."""
    tok = access_token()
    ci = creator_info(tok)
    opts = ci.get("privacy_level_options") or ["SELF_ONLY"]
    if not privacy:
        privacy = "PUBLIC_TO_EVERYONE" if "PUBLIC_TO_EVERYONE" in opts else "SELF_ONLY"
    if privacy not in opts:
        raise RuntimeError(f"privacy {privacy} not allowed for this account (allowed: {opts})")
    src = _source(pathlib.Path(path).stat().st_size)
    post_info = {
        "title": caption[:2200], "privacy_level": privacy,
        "disable_comment": (not allow_comments) or bool(ci.get("comment_disabled")),
        "disable_duet": (not allow_duet) or bool(ci.get("duet_disabled")),
        "disable_stitch": (not allow_stitch) or bool(ci.get("stitch_disabled")),
        "video_cover_timestamp_ms": 1000,
    }
    r = requests.post(f"{API}/post/publish/video/init/", headers=_h(tok),
                      json={"post_info": post_info, "source_info": src}, timeout=60)
    d = _check(r, "direct post init").get("data", {})
    _send_file(d["upload_url"], path, src)
    wait_status(tok, d["publish_id"], want=("PUBLISH_COMPLETE",))
    return d["publish_id"]


def tiktok_caption(spec):
    """TikTok allows 5 hashtags max on his account's captions; keep the first five."""
    cap = spec.get("tiktok_caption") or spec.get("reel_caption") or spec.get("description", "")
    words, tags, out = cap.split(), 0, []
    for w in words:
        if w.startswith("#"):
            if w.lower() in ("#reels", "#reel", "#shorts"):
                continue
            tags += 1
            if tags > 5:
                continue
        out.append(w)
    return " ".join(out)


def notify_draft(spec, publish_id):
    """Inbox mode: leave the caption on a 'TikTok drafts' issue so GitHub emails it to him."""
    repo, tokn = os.environ.get("GITHUB_REPOSITORY"), os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if not (repo and tokn):
        return
    env = {**os.environ, "GH_TOKEN": tokn}
    run = lambda *a, inp=None: subprocess.run(["gh", *a], env=env, input=inp, text=True, capture_output=True)
    out = run("issue", "list", "--repo", repo, "--state", "open", "--search", "TikTok drafts in:title", "--json", "number,title")
    nums = [i["number"] for i in json.loads(out.stdout or "[]") if i["title"] == "TikTok drafts"]
    if not nums:
        made = run("issue", "create", "--repo", repo, "--title", "TikTok drafts",
                   "--body", "Each new Short sent to the TikTok inbox shows up here with its caption to paste.")
        if made.returncode:
            return
        nums = [int(made.stdout.strip().rsplit("/", 1)[-1])]
    body = (f"📥 **{spec.get('title', 'New Short')}** is in your TikTok inbox (draft).\n\n"
            f"Open TikTok → Inbox → the upload notification, paste this caption, then Post:\n\n```\n{tiktok_caption(spec)}\n```")
    run("issue", "comment", str(nums[0]), "--repo", repo, "--body-file", "-", inp=body)


def post(folder, spec, video_path):
    path = video_path(folder, spec)
    mode = (os.environ.get("TIKTOK_MODE") or "inbox").strip()
    if mode == "direct":
        return "direct:" + direct_post(path, tiktok_caption(spec))
    pid = send_to_inbox(path)
    notify_draft(spec, pid)
    return "inbox:" + pid
