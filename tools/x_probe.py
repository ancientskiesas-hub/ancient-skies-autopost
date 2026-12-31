"""Anonymous probe of x.com's JS layout (prints structure only, no secrets). Used to fix tools/x_twikit_patch.py."""
import re, httpx
from urllib.parse import urljoin
from twikit.x_client_transaction import transaction as tx
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
c = httpx.Client(follow_redirects=True, timeout=30, headers={"User-Agent": UA})
page = c.get("https://x.com").text
urls = sorted(set(re.findall(r"https://abs\.twimg\.com/[\w./-]+\.js", page)))
dyn = [u for u in urls if "startup-dynamic" in u]
print("dyn urls:", dyn)
for u in dyn:
    t = c.get(u).text
    if "x-client-transaction-id" not in t: continue
    print("FILE", u, len(t))
    for m in re.finditer(r"import\(", t):
        ctx = t[m.start():m.start() + 120].replace("\n", " ")
        print("  IMPORT@", m.start(), ctx)
    i = t.find("function oc(){")
    print("OC:", t[i:i + 1500])
    for m in re.finditer(r"\.then\(\w+=>\w+\.default\(\)\)", t):
        print("  DEFAULT@", m.start(), t[max(0, m.start() - 200):m.start() + 60].replace("\n", " "))
