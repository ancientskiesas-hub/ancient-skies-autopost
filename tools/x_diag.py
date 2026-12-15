"""Diagnose twikit's 'Couldn't get KEY_BYTE indices' (no cookies used, nothing secret printed)."""
import re, httpx
from twikit.x_client_transaction import transaction as tx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
r = c.get("https://x.com")
page = r.text
print("status", r.status_code, "len", len(page), "final", r.url)
for m in list(re.finditer(r"ondemand", page))[:8]:
    print("CTX:", page[max(0, m.start()-120): m.end()+120].replace("\n", " "))
idx = re.search(r""",(\d+):["']ondemand\.s["']""", page)
print("index match", idx and idx.group(0))
fn = None
if idx:
    h = re.search(r',{}:"([0-9a-f]+)"'.format(idx.group(1)), page)
    print("hash match", h and h.group(0))
    fn = h and h.group(1)
if not fn:
    m = re.search(r"""['"]ondemand\.s['"]:\s*['"](\w*)['"]""", page)
    fn = m and m.group(1)
print("filename", fn)
if fn:
    js = c.get(f"https://abs.twimg.com/responsive-web/client-web/ondemand.s.{fn}a.js").text
    print("js len", len(js))
    print("INDICES_REGEX", tx.INDICES_REGEX.pattern, [i.group(2) for i in tx.INDICES_REGEX.finditer(js)][:10])
    for m in list(re.finditer(r"16\)", js))[:6]:
        print("JS16:", js[max(0, m.start()-80): m.end()+10])
