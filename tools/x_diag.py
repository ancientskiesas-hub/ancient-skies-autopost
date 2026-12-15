"""Diagnose twikit's 'Couldn't get KEY_BYTE indices' (no cookies used, nothing secret printed)."""
import re, httpx
from twikit.x_client_transaction import transaction as tx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
page = c.get("https://x.com").text
print("twitter-site-verification" in page, "loading-x-anim" in page)
srcs = re.findall(r'src="(https://abs\.twimg\.com/[^"]+\.js)"', page)
print("scripts:", srcs)
print("inline script heads:", [s[:150] for s in re.findall(r"<script[^>]*>(.{20,}?)</script>", page, re.S)][:8])
for s in srcs:
    js = c.get(s).text
    hits = [m.start() for m in re.finditer("ondemand", js)]
    print(s, len(js), "ondemand hits", len(hits))
    for p in hits[:3]:
        print("  CTX:", js[max(0, p-200): p+200])
