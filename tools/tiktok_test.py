"""Manual TikTok test: sends one Short to the inbox (draft) or posts it privately (Only me).
Posted Shorts have their video.mp4 deleted, so this pulls it back out of git history."""
import json, os, pathlib, subprocess, sys

sys.path.insert(0, os.path.dirname(__file__))
import tiktok  # noqa: E402

folder = (os.environ.get("FOLDER") or "").strip().rstrip("/")
if not folder:
    shorts = [p for p in sorted(pathlib.Path("queue/posted").glob("*"), reverse=True)
              if (p / "meta.json").exists() and json.loads((p / "meta.json").read_text()).get("kind") == "short"]
    folder = str(shorts[0])
folder = pathlib.Path(folder)
spec = json.loads((folder / "meta.json").read_text())
video = folder / spec.get("video", "video.mp4")
if not video.exists():
    out = pathlib.Path("/tmp/tiktok-test.mp4")
    for name in (str(video), str(video).replace("queue/posted/", "queue/approved/")):
        sha = subprocess.run(["git", "log", "--all", "--format=%H", "-1", "--diff-filter=A", "--", name],
                             capture_output=True, text=True).stdout.strip()
        if sha:
            out.write_bytes(subprocess.run(["git", "show", f"{sha}:{name}"], capture_output=True).stdout)
            break
    if not out.exists() or out.stat().st_size < 1000:
        sys.exit(f"couldn't find the video for {folder}")
    video = out
print(f"Video: {folder.name} ({video.stat().st_size / 1e6:.1f} MB)")

tok = tiktok.access_token()
print("Account:", tiktok.user_info(tok).get("display_name"))
ci = tiktok.creator_info(tok)
print("Privacy options:", ci.get("privacy_level_options"), "| max video seconds:", ci.get("max_video_post_duration_sec"))

if os.environ.get("MODE") == "public":
    pid = tiktok.direct_post(video, tiktok.tiktok_caption(spec), privacy="PUBLIC_TO_EVERYONE")
    print(f"✅ Posted publicly. publish_id {pid}")
elif os.environ.get("MODE") == "private":
    pid = tiktok.direct_post(video, tiktok.tiktok_caption(spec), privacy="SELF_ONLY")
    print(f"✅ Posted privately (Only me). publish_id {pid}")
else:
    pid = tiktok.send_to_inbox(video)
    tiktok.notify_draft(spec, pid)
    print(f"✅ Sent to the TikTok inbox. publish_id {pid}")
