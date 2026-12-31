"""Anonymous probe of x.com's JS layout (prints structure only, no secrets). Used to fix tools/x_twikit_patch.py."""
import re, httpx
from twikit.x_client_transaction import transaction as tx
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
c = httpx.Client(follow_redirects=True, timeout=30, headers={"User-Agent": UA})
r = c.get("https://x.com")
page = r.text
print("status", r.status_code, "len", len(page))
urls = sorted(set(re.findall(r"https://abs\.twimg\.com/[\w./-]+\.js", page)))
print("js urls in page:", len(urls))
for u in urls[:40]: print(" ", u)
print("ondemand mentions:", [m.start() for m in re.finditer("ondemand", page)][:5])
for m in list(re.finditer(r"ondemand[^,;]{0,80}", page))[:5]: print("  ctx:", m.group(0))
print("anim ids:", re.findall(r'id="(loading-x-anim[^"]*)"', page)[:8])
seen = {}
def scan(u, depth=0):
    if u in seen or depth > 2 or len(seen) > 60: return
    try: t = c.get(u).text
    except Exception as e: print("ERR", u, e); return
    seen[u] = t
    ind = [m.group(0) for m in tx.INDICES_REGEX.finditer(t)]
    flag = "x-client-transaction-id" in t
    print(("  " * depth) + f"{u.split('/')[-1]} len={len(t)} txid={flag} indices={len(ind)}")
    if flag:
        i = t.find("x-client-transaction-id")
        print("    ctx:", t[max(0, i - 200):i + 300].replace("\n", " "))
    if ind: print("    INDICES sample:", ind[:3])
    if depth < 2:
        subs = set(re.findall(r"""["'`](\.?/?[\w./-]*[\w-]+\.js)["'`]""", t))
        for s in list(subs)[:25]:
            if s.startswith("http"): continue
            base = u.rsplit("/", 1)[0] + "/"
            from urllib.parse import urljoin
            scan(urljoin(base, s), depth + 1)
for u in urls:
    if "entry" in u or "main" in u or "startup" in u or "client" in u: scan(u)
print("done; scanned", len(seen))
