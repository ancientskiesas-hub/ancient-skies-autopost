"""Keeps the uploader awake so videos post on time.

GitHub's hourly schedule is unreliable (runs get skipped for hours), so instead of
relying on it, each upload run:
  1. posts whatever is due (tools/upload.py),
  2. if anything is still waiting in queue/approved/, sleeps until the next post_at
     and posts it, and
  3. shortly before the job's 6-hour limit, starts a fresh run of itself so the
     wait carries on. When the queue is empty, the chain stops.

Any push of a new queue/approved/*/meta.json starts a chain, and the schedule in
upload.yml restarts it as a backup if it ever breaks.
"""
import json, os, pathlib, subprocess, sys, time
from datetime import datetime, timezone

ROOT = pathlib.Path("queue/approved")
BUDGET = 5 * 3600 + 25 * 60      # stay well inside the 6 h job limit
UPLOAD_ROOM = 40 * 60            # time kept free for a long-form upload
START = time.time()
REPO = os.environ.get("GITHUB_REPOSITORY", "")
WORKFLOW = os.environ.get("UPLOAD_WORKFLOW", "upload.yml")


def log(msg):
    print(f"[{datetime.now(timezone.utc):%H:%M:%SZ}] {msg}", flush=True)


def left():
    return BUDGET - (time.time() - START)


def next_due():
    """Earliest post_at among approved items that still have platforms to do, or None."""
    best = None
    for meta in ROOT.glob("*/meta.json"):
        try:
            spec = json.loads(meta.read_text())
        except Exception:
            continue
        if not spec.get("post_at"):
            continue
        t = datetime.fromisoformat(spec["post_at"].replace("Z", "+00:00")).timestamp()
        best = t if best is None else min(best, t)
    return best


def approved_names():
    return {m.parent.name for m in ROOT.glob("*/meta.json")}


def pull():
    subprocess.run(["git", "pull", "--rebase", "-q", "origin", "main"], capture_output=True)


def relaunch():
    if not REPO or not os.environ.get("GH_TOKEN"):
        log("can't relaunch (no token); the backup schedule will pick it up")
        return
    r = subprocess.run(["gh", "api", "-X", "POST",
                        f"repos/{REPO}/actions/workflows/{WORKFLOW}/dispatches", "-f", "ref=main"],
                       capture_output=True, text=True)
    log("relaunched the uploader for the next stretch" if r.returncode == 0
        else f"relaunch failed: {r.stderr.strip()}")


def target_for(nd):
    # upload.py treats anything within 10 minutes of post_at as due
    t = nd - 9 * 60
    return t if t > time.time() else time.time() + 10 * 60  # due but unfinished: retry in 10 min


def main():
    failures = 0
    while True:
        pull()
        rc = subprocess.run([sys.executable, "tools/upload.py"]).returncode
        failures += rc != 0
        pull()
        nd = next_due()
        if nd is None:
            log("queue is empty, nothing left to wait for")
            break
        seen = approved_names()
        target = target_for(nd)
        log(f"next post in {(target - time.time())/60:.0f} min, waiting")
        # Wait in 5-minute steps, re-checking the queue so a newly approved
        # video with an earlier time isn't stuck behind a long wait.
        while time.time() < target:
            if left() < UPLOAD_ROOM:
                log("near this run's time limit; handing over to a fresh run")
                relaunch()
                sys.exit(1 if failures else 0)
            time.sleep(max(min(300, target - time.time(), left() - UPLOAD_ROOM + 1), 1))
            pull()
            nd = next_due()
            if nd is None:
                log("queue emptied while waiting")
                sys.exit(1 if failures else 0)
            names = approved_names()
            if names - seen:
                log("new video approved; checking it now")
                break
            if nd - 9 * 60 > time.time():
                target = min(target, nd - 9 * 60)
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
