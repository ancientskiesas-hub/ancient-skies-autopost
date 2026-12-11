"""Pull recent comments from the Facebook Page and Instagram account, encrypted.

The repo is public, so the comments are never written in plain text: they are
encrypted with tools/comments_pubkey.pem (AES-256-GCM key wrapped with RSA-OAEP)
and saved to inbox/comments.enc. Only the holder of the matching private key
(kept outside this repo) can read them.

Triggered by pushing requests/comments-check.txt. Optional env DAYS (default 14).
"""
import base64, json, os, sys, time, datetime as dt
import requests
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

GRAPH = "https://graph.facebook.com/v21.0"
TOKEN = os.environ["FB_PAGE_TOKEN"]
PAGE = os.environ["FB_PAGE_ID"]
IG = os.environ.get("IG_USER_ID", "")
DAYS = int(os.environ.get("DAYS", "14"))
since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=DAYS)
errors = []


def get(path, **params):
    params["access_token"] = TOKEN
    url, out = f"{GRAPH}/{path}", []
    for _ in range(10):  # follow up to 10 pages
        r = requests.get(url, params=params, timeout=60)
        j = r.json()
        if "error" in j:
            errors.append(f"{path}: {j['error'].get('message')}")
            return out
        out += j.get("data", [])
        url, params = j.get("paging", {}).get("next"), {}
        if not url:
            break
    return out


def recent(ts):
    try:
        return dt.datetime.fromisoformat(ts.replace("+0000", "+00:00")) >= since
    except Exception:
        return True


def fb_comments(obj_id):
    cs = get(f"{obj_id}/comments", fields="id,from,message,created_time,comment_count,"
             "comments.limit(25){from,message,created_time}", filter="toplevel", order="reverse_chronological", limit=50)
    return [{"id": c["id"], "from": (c.get("from") or {}).get("name", "?"), "text": c.get("message", ""),
             "time": c.get("created_time"),
             "replies": [{"from": (r.get("from") or {}).get("name", "?"), "text": r.get("message", ""), "time": r.get("created_time")}
                         for r in (c.get("comments") or {}).get("data", [])]}
            for c in cs if recent(c.get("created_time", ""))]


out = {"fetched_at": dt.datetime.now(dt.timezone.utc).isoformat(), "days": DAYS, "facebook": [], "instagram": []}

# Facebook: regular posts plus Reels (Reels don't always show up in /posts)
seen = set()
for edge, fields in (("posts", "id,message,created_time,permalink_url"),
                     ("video_reels", "id,description,created_time,permalink_url")):
    for p in get(f"{PAGE}/{edge}", fields=fields, limit=50):
        if p["id"] in seen:
            continue
        seen.add(p["id"])
        cs = fb_comments(p["id"])
        if cs:
            out["facebook"].append({"post_id": p["id"], "kind": edge, "title": (p.get("message") or p.get("description") or "")[:120],
                                    "url": p.get("permalink_url"), "comments": cs})

# Instagram
if IG:
    for m in get(f"{IG}/media", fields="id,caption,permalink,timestamp,comments_count", limit=50):
        if not m.get("comments_count"):
            continue
        cs = get(f"{m['id']}/comments", fields="id,username,text,timestamp,replies{username,text,timestamp}", limit=50)
        cs = [{"id": c["id"], "from": c.get("username", "?"), "text": c.get("text", ""), "time": c.get("timestamp"),
               "replies": [{"from": r.get("username", "?"), "text": r.get("text", ""), "time": r.get("timestamp")}
                           for r in (c.get("replies") or {}).get("data", [])]}
              for c in cs if recent(c.get("timestamp", ""))]
        if cs:
            out["instagram"].append({"media_id": m["id"], "title": (m.get("caption") or "")[:120], "url": m.get("permalink"), "comments": cs})

out["errors"] = errors
data = json.dumps(out, ensure_ascii=False).encode()

pub = serialization.load_pem_public_key(open("tools/comments_pubkey.pem", "rb").read())
key, nonce = AESGCM.generate_key(256), os.urandom(12)
blob = {
    "key": base64.b64encode(pub.encrypt(key, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))).decode(),
    "nonce": base64.b64encode(nonce).decode(),
    "data": base64.b64encode(AESGCM(key).encrypt(nonce, data, None)).decode(),
}
os.makedirs("inbox", exist_ok=True)
json.dump(blob, open("inbox/comments.enc", "w"))
print(f"Saved {sum(len(p['comments']) for p in out['facebook'])} Facebook and "
      f"{sum(len(p['comments']) for p in out['instagram'])} Instagram comments (encrypted). Errors: {len(errors)}")
