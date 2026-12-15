"""Diagnose X's new web build (x-web). Uses login cookies only to load x.com; prints no cookie values."""
import os, re, httpx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
ck = {"auth_token": os.environ.get("X_AUTH_TOKEN", ""), "ct0": os.environ.get("X_CT0", "")}
secrets = [v for v in ck.values() if v]
def clean(s):
    for v in secrets: s = s.replace(v, "<secret>")
    return s
c = httpx.Client(headers=H, follow_redirects=False, timeout=30)
for u in ("https://x.com", "https://x.com/home"):
    r = c.get(u, cookies=ck)
    print("==", u, r.status_code, "location", r.headers.get("location"), "len", len(r.text))
    print(clean(re.sub(r"\s+", " ", r.text))[:1500])
# logged-out bundle: how does the new build make x-client-transaction-id?
c2 = httpx.Client(headers=H, follow_redirects=True, timeout=30)
page = c2.get("https://x.com").text
urls = sorted(set(re.findall(r'https://abs\.twimg\.com/[^"\'\s\\]+\.js', page)))
seen = set(urls); queue = list(urls)
while queue:
    u = queue.pop(0)
    try: js = c2.get(u).text
    except Exception: continue
    for kw in ("transaction", "twitter-site-verification", "loading-x-anim", "KEY_BYTE", "fromCharCode(", "subtle.digest"):
        hits = [m.start() for m in re.finditer(re.escape(kw), js, re.I)]
        if hits:
            print(f"{u.rsplit('/',1)[1]} [{kw}] x{len(hits)}")
            for p in hits[:2]:
                print("   ", js[max(0, p-250): p+250].replace("\n", " "))
    base = u.rsplit("/", 1)[0]
    for r in re.findall(r'["\']((?:\.{0,2}/)?(?:[\w-]+/)*[\w.-]+\.js)["\']', js):
        full = r if r.startswith("http") else base + "/" + r.split("/")[-1]
        if "abs.twimg.com" in full and full not in seen:
            seen.add(full); queue.append(full)
print("files", len(seen))
