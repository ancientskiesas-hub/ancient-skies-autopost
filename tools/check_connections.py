"""Read-only check of every connection. Posts nothing."""
import os, requests
ok = True
def line(name, good, msg):
    global ok
    ok &= good
    print(("OK   " if good else "FAIL ") + name + ": " + msg)
if os.environ.get("YT_REFRESH_TOKEN"):
    r = requests.post("https://oauth2.googleapis.com/token", data={"grant_type": "refresh_token",
        "refresh_token": os.environ["YT_REFRESH_TOKEN"], "client_id": os.environ.get("YT_CLIENT_ID"),
        "client_secret": os.environ.get("YT_CLIENT_SECRET")}, timeout=30)
    if r.ok:
        ch = requests.get("https://www.googleapis.com/youtube/v3/channels", params={"part": "snippet", "mine": "true"},
                          headers={"Authorization": "Bearer " + r.json()["access_token"]}, timeout=30).json()
        line("YouTube", True, ", ".join(i["snippet"]["title"] for i in ch.get("items", [])) or "connected")
    else:
        line("YouTube", False, "token refresh failed, run Connect YouTube again")
else:
    line("YouTube", False, "not connected yet (run Connect YouTube)")
tok = os.environ.get("FB_PAGE_TOKEN")
if tok and os.environ.get("FB_PAGE_ID"):
    r = requests.get(f"https://graph.facebook.com/v21.0/{os.environ['FB_PAGE_ID']}", params={"fields": "name", "access_token": tok}, timeout=30)
    line("Facebook Page", r.ok, r.json().get("name", r.text[:200]))
else:
    line("Facebook Page", False, "FB_PAGE_TOKEN / FB_PAGE_ID not set")
if tok:  # which permissions the Page token has (names only); comments under our own posts need pages_manage_engagement
    r = requests.get("https://graph.facebook.com/v21.0/debug_token", params={"input_token": tok, "access_token": tok}, timeout=30)
    scopes = (r.json().get("data") or {}).get("scopes", []) if r.ok else []
    d = (r.json().get("data") or {}) if r.ok else {}
    exp = d.get("expires_at")
    print("     Token type:", d.get("type"), "| expires:", "never" if exp == 0 else (__import__("datetime").datetime.utcfromtimestamp(exp).isoformat() + "Z" if exp else "unknown"))
    print("     Facebook permissions:", ", ".join(sorted(scopes)) or f"couldn't read ({r.status_code})")
    print("     Can comment on own posts:", "yes" if "pages_manage_engagement" in scopes else "NO, pages_manage_engagement is missing")
if tok and os.environ.get("IG_USER_ID"):
    r = requests.get(f"https://graph.facebook.com/v21.0/{os.environ['IG_USER_ID']}", params={"fields": "username", "access_token": tok}, timeout=30)
    line("Instagram", r.ok, "@" + r.json().get("username", "") if r.ok else r.text[:200])
else:
    line("Instagram", False, "IG_USER_ID not set")
