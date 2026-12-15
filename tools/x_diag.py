"""Diagnose twikit's 'Couldn't get KEY_BYTE indices'. Uses the login cookies only to load x.com; prints no cookie values."""
import os, re, httpx
from twikit.x_client_transaction import transaction as tx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
ck = {"auth_token": os.environ.get("X_AUTH_TOKEN", ""), "ct0": os.environ.get("X_CT0", "")}
for label, cookies in (("logged-in", ck), ("logged-out", None)):
    page = c.get("https://x.com/home" if cookies else "https://x.com", cookies=cookies).text
    print("==", label, "len", len(page), "verification meta", "twitter-site-verification" in page,
          "anim", "loading-x-anim" in page, "ondemand", page.count("ondemand"))
    for m in list(re.finditer("ondemand", page))[:3]:
        print("  PAGE CTX:", page[max(0, m.start()-150): m.end()+150])
    urls = sorted(set(re.findall(r'https://abs\.twimg\.com/[^"\'\s\\]+\.js', page)))
    print("js urls in page:", urls[:20])
    seen = set(urls); queue = list(urls); n = 0; found = []
    while queue and n < 300:
        u = queue.pop(0); n += 1
        try:
            js = c.get(u).text
        except Exception:
            continue
        ind = [i.group(2) for i in tx.INDICES_REGEX.finditer(js)]
        od = js.count("ondemand")
        if ind or od:
            found.append(u)
            print(u, len(js), "indices", ind[:8], "ondemand", od)
            for m in list(re.finditer("ondemand", js))[:2]:
                print("  CTX:", js[max(0, m.start()-150): m.end()+150])
        base = u.rsplit("/", 1)[0]
        for r in re.findall(r'["\']((?:\.{0,2}/)?(?:[\w-]+/)*[\w.-]+\.js)["\']', js):
            full = r if r.startswith("http") else base + "/" + r.split("/")[-1]
            if "abs.twimg.com" in full and full not in seen:
                seen.add(full); queue.append(full)
    print("scanned", n, "remaining", len(queue), "found", len(found))
