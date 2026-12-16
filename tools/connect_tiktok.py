"""One-time 'Connect TikTok' flow: gets a TikTok refresh token for the Ancient Skies account.

Opens a GitHub issue with a sign-in link. After approving in TikTok you land on
ancientskies.org/tiktok/callback/, which shows a code with a Copy button. Paste that code
(or the whole address) as a comment on the issue. This script swaps it for tokens, saves the
refresh token into the TIKTOK_REFRESH_TOKEN secret, says which account it connected,
deletes the comment and closes the issue. TikTok refresh tokens last about a year.
"""
import json, os, secrets, subprocess, sys, time, urllib.parse

sys.path.insert(0, os.path.dirname(__file__))
import tiktok  # noqa: E402

REPO = os.environ["GITHUB_REPOSITORY"]
OWNER = REPO.split("/")[0]


def gh(*args, token=None, inp=None):
    env = {**os.environ, "GH_TOKEN": token or os.environ["GITHUB_TOKEN"]}
    r = subprocess.run(["gh", *args], env=env, input=inp, text=True, capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr)
    return r.stdout


state = secrets.token_urlsafe(16)
url = tiktok.AUTH + "?" + urllib.parse.urlencode({
    "client_key": os.environ["TIKTOK_CLIENT_KEY"], "scope": tiktok.SCOPES, "response_type": "code",
    "redirect_uri": tiktok.REDIRECT, "state": state})

body = f"""**Connect TikTok to the Ancient Skies uploader**

1. Open this link on a computer or phone browser: [Sign in with TikTok]({url})
2. Sign in as **the Ancient Skies TikTok account** and allow access.
3. You land on an Ancient Skies page with a code. Tap **Copy code**, come back here and paste it as a comment.

The code lasts a few minutes. This issue waits 20 minutes, then closes itself.
"""
issue = json.loads(gh("api", f"repos/{REPO}/issues", "-f", "title=Connect TikTok", "-f", f"body={body}"))
num = issue["number"]
print(f"Issue opened: {issue['html_url']}")

deadline = time.time() + 20 * 60
seen = set()
while time.time() < deadline:
    for c in json.loads(gh("api", f"repos/{REPO}/issues/{num}/comments?per_page=100")):
        if c["id"] in seen:
            continue
        seen.add(c["id"])
        if c["user"]["login"].lower() != OWNER.lower() and c.get("author_association") not in ("OWNER", "MEMBER", "COLLABORATOR"):
            continue
        text = c["body"].strip().strip("`").strip()
        gh("api", "-X", "DELETE", f"repos/{REPO}/issues/comments/{c['id']}")
        if text.startswith("http"):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(text).query)
            code, st = q.get("code", [None])[0], q.get("state", [None])[0]
            if st and st != state:
                gh("api", f"repos/{REPO}/issues/{num}/comments", "-f", "body=That link was from an older attempt. Please use the sign-in link in this issue.")
                continue
        else:
            code = text.split()[0] if text else None
        if not code:
            continue
        try:
            tok = tiktok.exchange_code(code)
        except Exception as e:
            msg = "TikTok didn't accept that code. Open the sign-in link again and paste the new code."
            print(msg, str(e)[:300])
            gh("api", f"repos/{REPO}/issues/{num}/comments", "-f", f"body={msg}")
            continue
        print(f"::add-mask::{tok['refresh_token']}")
        print(f"::add-mask::{tok['access_token']}")
        gh("secret", "set", "TIKTOK_REFRESH_TOKEN", "--repo", REPO, token=os.environ["GH_PAT"], inp=tok["refresh_token"])
        try:
            who = tiktok.user_info(tok["access_token"]).get("display_name") or "unknown account"
        except Exception as e:
            who = f"(couldn't read the name: {str(e)[:120]})"
        granted = tok.get("scope", "")
        done = f"✅ Connected TikTok: **{who}**\n\nPermissions granted: `{granted}`"
        for need in ("video.upload", "video.publish"):
            if need not in granted:
                done += f"\n\n⚠️ `{need}` wasn't granted, so some posting won't work. Run Connect TikTok again and allow everything."
        print(done)
        gh("api", f"repos/{REPO}/issues/{num}/comments", "-f", f"body={done}")
        gh("api", "-X", "PATCH", f"repos/{REPO}/issues/{num}", "-f", "state=closed")
        sys.exit(0)
    time.sleep(2)

gh("api", f"repos/{REPO}/issues/{num}/comments", "-f", "body=Timed out — run **Connect TikTok** again when ready.")
gh("api", "-X", "PATCH", f"repos/{REPO}/issues/{num}", "-f", "state=closed")
sys.exit(1)
