"""Diagnose X's new web build (x-web): find the client-transaction-id generator. Prints no cookie values."""
import os, re, httpx
from urllib.parse import urljoin
from twikit.x_client_transaction import transaction as tx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
ck = {"auth_token": os.environ.get("X_AUTH_TOKEN", ""), "ct0": os.environ.get("X_CT0", "")}
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
page = c.get("https://x.com", cookies=ck).text
entry = re.search(r'https://abs\.twimg\.com/x-web/x-web/entry-client-[0-9a-f]+\.js', page).group(0)
js = c.get(entry).text
g = re.search(r"getClientTransactionId:\(e,t\)=>(\w+)\(", js).group(1)
imp = [m for m in re.finditer(r"import\{([^}]*)\}from[\"'`]([^\"'`]+)[\"'`]", js) if re.search(r"\b(\w+) as " + g + r"\b", m.group(1))][0]
exp_name = re.search(r"\b(\w+) as " + g + r"\b", imp.group(1)).group(1)
print("raw import path", imp.group(2))
src = urljoin(entry, imp.group(2))
print("generator", g, "= export", exp_name, "from", src)
mod = c.get(src).text
print("module len", len(mod))
em = list(re.finditer(r"export\{([^}]*)\}", mod))
local = exp_name
for e in em:
    m = re.search(r"\b(\w+) as " + re.escape(exp_name) + r"\b", e.group(1))
    if m: local = m.group(1)
print("local name", local)
for m in list(re.finditer(r"(?:function |[,;{ ]|var |let |const )" + re.escape(local) + r"(?:=|\()", mod))[:2]:
    print("DEF:", mod[m.start(): m.start()+2500])
def show(name, n=1800):
    for m in list(re.finditer(r"(?:function |[,;{ ]|var |let |const )" + re.escape(name) + r"(?:=|\()", mod))[:2]:
        print(f"DEF {name}:", mod[m.start(): m.start()+n]); print("-----")
chunk_rel = re.search(r"function \w+\(\)\{return \w+\?\?=\w+\(\(\)=>import\(`([^`]+)`\)\.then\(e=>e\.default\(\)\)", mod).group(1)
curl = urljoin(src, chunk_rel)
ch = c.get(curl).text
print("CHUNK", curl, "len", len(ch))
print("INDICES_REGEX hits:", [i.group(2) for i in tx.INDICES_REGEX.finditer(ch)][:12])
for kw in ("verification", "loading-x-anim", "obfiowerehiring", "SHA-256", "digest", "1682924400", "16)", "fromCharCode"):
    hits=[x.start() for x in re.finditer(re.escape(kw), ch)]
    print(f"[{kw}] x{len(hits)}")
    for p in hits[:2]:
        print("   ", ch[max(0, p-400): p+400])
print("HEAD:", ch[:3000])
print("TAIL:", ch[-1500:])
