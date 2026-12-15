"""Diagnose twikit's 'Couldn't get KEY_BYTE indices' (no cookies used, nothing secret printed)."""
import re, httpx
from twikit.x_client_transaction import transaction as tx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
page = c.get("https://x.com").text
urls = sorted(set(re.findall(r'https://abs\.twimg\.com/[^"\'\s\\]+\.js', page)))
print("js urls in page:", len(urls), urls[:15])
seen = set(urls); queue = list(urls); n = 0
while queue and n < 60:
    u = queue.pop(0); n += 1
    try:
        js = c.get(u).text
    except Exception as e:
        print("ERR", u, e); continue
    ind = [i.group(2) for i in tx.INDICES_REGEX.finditer(js)]
    od = js.count("ondemand")
    if ind or od:
        print(u, len(js), "indices", ind[:8], "ondemand", od)
        for m in list(re.finditer("ondemand", js))[:2]:
            print("  CTX:", js[max(0, m.start()-150): m.end()+150])
    rel = re.findall(r'["\'](\.?/?(?:assets/)?[\w.-]+-[0-9a-f]{6,}\.js)["\']', js)
    base = u.rsplit("/", 1)[0]
    for r in rel:
        full = base + "/" + r.split("/")[-1]
        if full not in seen:
            seen.add(full); queue.append(full)
print("scanned", n, "remaining", len(queue))
