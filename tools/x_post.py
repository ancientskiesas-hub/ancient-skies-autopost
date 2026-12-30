"""Post approved Ancient Skies news posts to X, using twikit (X's website API, no paid API key).

Matthew chose this route knowing the risk: X can lock or suspend accounts that use
unofficial tools. To keep that risk low, this script is deliberately slow:
  - at most ONE post per run,
  - at least MIN_GAP_MIN minutes between posts,
  - no daily cap by default (Matthew, Dec 15, 2026: "you can go over 10 posts a day");
    set X_DAILY_CAP to a number to bring one back,
  - it signs in with the browser cookies in the X_AUTH_TOKEN / X_CT0 secrets
    (no password stored, no repeated logins).

Queue layout (news only, no replies to other accounts):
  x/approved/<YYYY-MM-DD>-<slug>/post.json
    {"text": "post text (no hashtags, no links)",
     "image": "image.jpg",               # optional, in the same folder; free-to-use space-agency image
     "image_alt": "alt text",            # optional
     "video": "clip.mp4",                # optional instead of image: short space-agency clip (MP4 H.264, <=2:20, <=50 MB)
     "gif": "clip.gif",                  # optional instead of image: animated GIF (<=15 MB)
     "thread": [{"text": "why it matters"},          # optional: replies under our own post, in order
                {"text": "comparison + question?", "image": "thread2.jpg", "image_alt": "..."}],
     "reply_text": "Source: <link>",     # optional, always posted last in the thread
     "post_at": "2026-12-12T18:00:00Z"}
After posting, the folder moves to x/posted/ with posted.json (tweet id + time).
"""
import asyncio, datetime as dt, json, os, pathlib, random, shutil, sys
from zoneinfo import ZoneInfo

from twikit import Client

MIN_GAP_MIN = int(os.environ.get("X_MIN_GAP_MIN", "15"))
DAILY_CAP = int(os.environ.get("X_DAILY_CAP", "0"))  # 0 = no daily cap
ROOT = pathlib.Path("x")
STATE = ROOT / "state.json"
CT = ZoneInfo("America/Chicago")
now = dt.datetime.now(dt.timezone.utc)


def parse(ts):
    return dt.datetime.fromisoformat(ts.replace("Z", "+00:00"))


state = json.loads(STATE.read_text()) if STATE.exists() else {"posted": []}
recent = [parse(t) for t in state["posted"]]
today = now.astimezone(CT).date()
if DAILY_CAP and sum(1 for t in recent if t.astimezone(CT).date() == today) >= DAILY_CAP:
    sys.exit(f"Daily cap of {DAILY_CAP} reached; waiting until tomorrow.")
if recent and now - max(recent) < dt.timedelta(minutes=MIN_GAP_MIN):
    sys.exit(f"Last post was under {MIN_GAP_MIN} min ago; waiting.")

due = []
for f in sorted((ROOT / "approved").glob("*/post.json")):
    p = json.loads(f.read_text())
    if parse(p.get("post_at", "1970-01-01T00:00:00Z")) <= now:
        due.append((parse(p["post_at"]), f.parent, p))
if not due:
    sys.exit("Nothing due.")
due.sort(key=lambda d: d[0])
_, folder, post = due[0]

if not (os.environ.get("X_AUTH_TOKEN") and os.environ.get("X_CT0")):
    sys.exit("Missing X_AUTH_TOKEN / X_CT0 secrets.")


# X client-transaction-id: twikit's KEY_BYTE lookup broke when X moved to its new "x-web" build
# (Dec 15, 2026). tools/x_twikit_patch.py finds the indices in the new build, then falls back to ondemand.s.
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import x_twikit_patch  # noqa: E402

x_twikit_patch.apply()


def _patch_twikit_tweet_parsing():
    """X's user objects no longer match twikit 2.3.3 (KeyError: 'urls'), so create_tweet posts the tweet
    and then crashes reading the reply. Fall back to just the new tweet's id so we never post twice."""
    import types
    from twikit.client import client as cl
    orig = cl.tweet_from_data

    def safe_tweet_from_data(client, data):
        try:
            t = orig(client, data)
            if t is not None:
                return t
            e = ValueError("empty tweet result")
        except Exception as err:
            e = err
        if True:
            r = data.get("result", data) if isinstance(data, dict) else {}
            r = r.get("tweet", r)
            tid = r.get("rest_id") or (r.get("legacy") or {}).get("id_str")
            if not tid:
                # X returned no tweet (often a silent media/spam rejection): report what came back instead of a bare raise
                raise RuntimeError(f"X returned no tweet ({type(e).__name__}: {e}); response: {str(data)[:300]}")
            print(f"tweet {tid} posted; twikit couldn't parse the response ({type(e).__name__}: {e})")
            return types.SimpleNamespace(id=tid)

    cl.tweet_from_data = safe_tweet_from_data


_patch_twikit_tweet_parsing()


async def main():
    client = Client("en-US")
    client.set_cookies({"auth_token": os.environ["X_AUTH_TOKEN"], "ct0": os.environ["X_CT0"]})
    media = []
    if post.get("video") or post.get("gif"):
        name, cat = (post["video"], "tweet_video") if post.get("video") else (post["gif"], "tweet_gif")
        mid = await client.upload_media(str(folder / name), wait_for_completion=True, media_category=cat)
        media = [mid]
    elif post.get("image"):
        mid = await client.upload_media(str(folder / post["image"]), wait_for_completion=True)
        if post.get("image_alt"):
            try:
                await client.create_media_metadata(mid, alt_text=post["image_alt"][:1000])
            except Exception as e:  # alt text is nice-to-have
                print("alt text skipped:", e)
        media = [mid]
    tw = await client.create_tweet(text=post["text"], media_ids=media or None)
    # Thread under our own post (Matthew, Dec 30, 2026): why it matters -> comparison/picture + question -> source last.
    # The main post is already up, so nothing here may raise (that would post it twice). If one part fails, the later
    # story parts are skipped but the source link is still tried.
    prev, thread_ids, thread_error, reply_id = tw.id, [], None, None
    for i, part in enumerate((post.get("thread") or [])[:4]):
        await asyncio.sleep(random.uniform(40, 80))
        try:
            pm = None
            if part.get("image") and (folder / part["image"]).exists():
                mid = await client.upload_media(str(folder / part["image"]), wait_for_completion=True)
                if part.get("image_alt"):
                    try:
                        await client.create_media_metadata(mid, alt_text=part["image_alt"][:1000])
                    except Exception as e:
                        print("thread alt text skipped:", e)
                pm = [mid]
            r = await client.create_tweet(text=part["text"], media_ids=pm, reply_to=prev)
            prev = r.id
            thread_ids.append(r.id)
        except Exception as e:
            thread_error = f"part {i + 2}: {type(e).__name__}: {str(e)[:300]}"
            print(f"thread stopped at {thread_error}")
            break
    if post.get("reply_text"):
        await asyncio.sleep(random.uniform(20, 40))
        try:
            r = await client.create_tweet(text=post["reply_text"], reply_to=prev)
            reply_id = r.id
        except Exception as e:
            print(f"source reply failed: {type(e).__name__}: {e}")
    return tw.id, reply_id, thread_ids, thread_error


try:
    tid, rid, thread_ids, thread_error = asyncio.run(main())
except Exception as e:
    # Any posting error (Matthew, Dec 15, 2026; 226 since Dec 14): wait 10 min and try again instead of holding.
    # Up to 3 automatic retries per post, then it waits for a person (error.txt).
    tries = post.get("retries", post.get("retries_226", 0))
    if tries < 3:
        post["retries"] = tries + 1
        post["last_error"] = f"{now.isoformat()} {type(e).__name__}: {str(e)[:300]}"
        post["post_at"] = (now + dt.timedelta(minutes=10)).strftime("%Y-%m-%dT%H:%M:%SZ")
        (folder / "post.json").write_text(json.dumps(post, indent=1, ensure_ascii=False))
        print(f"X error on {folder.name} ({type(e).__name__}: {str(e)[:200]}); retry {post['retries']}/3 at {post['post_at']}")
        sys.exit(0)
    (folder / "error.txt").write_text(f"{now.isoformat()} {type(e).__name__}: {e}\n")
    print(f"FAILED {folder.name}: {type(e).__name__}: {e}")
    sys.exit(1)

record = {"tweet_id": tid, "reply_id": rid, "posted_at": now.isoformat(), "url": f"https://x.com/i/status/{tid}"}
if thread_ids:
    record["thread_ids"] = thread_ids
if thread_error:
    record["thread_error"] = thread_error
(folder / "posted.json").write_text(json.dumps(record, indent=1))
(folder / "error.txt").unlink(missing_ok=True)
dest = ROOT / "posted" / folder.name
dest.parent.mkdir(parents=True, exist_ok=True)
shutil.move(str(folder), dest)
state["posted"] = [t.isoformat() for t in recent if now - t < dt.timedelta(days=2)] + [now.isoformat()]
STATE.write_text(json.dumps(state, indent=1))
print(f"Posted {folder.name}: https://x.com/i/status/{tid}")
