"""Diagnose X's new web build (x-web): find the client-transaction-id generator. Prints no cookie values."""
import os, re, httpx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
ck = {"auth_token": os.environ.get("X_AUTH_TOKEN", ""), "ct0": os.environ.get("X_CT0", "")}
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
page = c.get("https://x.com", cookies=ck).text
entry = re.search(r'https://abs\.twimg\.com/x-web/x-web/entry-client-[0-9a-f]+\.js', page).group(0)
base = entry.rsplit("/", 1)[0]
js = c.get(entry).text
g = re.search(r"getClientTransactionId:\(e,t\)=>(\w+)\(", js).group(1)
imp = [m for m in re.finditer(r"import\{([^}]*)\}from[\"'`]([^\"'`]+)[\"'`]", js) if re.search(r"\b(\w+) as " + g + r"\b", m.group(1))][0]
exp_name = re.search(r"\b(\w+) as " + g + r"\b", imp.group(1)).group(1)
src = base + "/" + imp.group(2).split("/")[-1]
print("generator", g, "= export", exp_name, "from", src)
mod = c.get(src).text
print("module len", len(mod)); print("MODULE:", mod)
em = re.search(r"export\{([^}]*)\}", mod[-20000:])
local = re.search(r"\b(\w+) as " + exp_name + r"\b", em.group(1)).group(1) if em else exp_name
print("local name", local)
for m in list(re.finditer(r"(?:function |[,;{ ]|var |let |const )" + re.escape(local) + r"(?:=|\()", mod))[:2]:
    print("DEF:", mod[m.start(): m.start()+1500])
for kw in ("obfiowerehiring", "SHA-256", "twitter-site-verification", "loading-x-anim", "ondemand", "x-client-transaction-id", "1682924400"):
    for p in [x.start() for x in re.finditer(kw, mod)][:3]:
        print(f"[{kw}]", mod[max(0, p-900): p+600])
        print("-----")
