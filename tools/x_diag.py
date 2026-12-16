"""Diagnose X's new web build (x-web). Uses login cookies only to load x.com; prints no cookie values."""
import os, re, httpx
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
     "Accept-Language": "en-US,en;q=0.9"}
ck = {"auth_token": os.environ.get("X_AUTH_TOKEN", ""), "ct0": os.environ.get("X_CT0", "")}
secrets = [v for v in ck.values() if v]
def clean(s):
    for v in secrets: s = s.replace(v, "<secret>")
    return s
c = httpx.Client(headers=H, follow_redirects=True, timeout=30)
page = c.get("https://x.com", cookies=ck).text
print("== logged-in x.com len", len(page), "verification", "twitter-site-verification" in page, "anim", "loading-x-anim" in page,
      "ondemand", page.count("ondemand"))
for kw in ("ondemand", "rweb_client_transaction_id_enabled", "twitter-site-verification", "loading-x-anim"):
    for m in list(re.finditer(kw, page))[:2]:
        print(f"[{kw}]", clean(page[max(0, m.start()-200): m.end()+200]))
urls = sorted(set(re.findall(r'https://abs\.twimg\.com/[^"\'\s\\]+\.js', page)))
print("js urls:", urls[:30])
seen = set(urls); queue = list(urls)
while queue and len(seen) < 400:
    u = queue.pop(0)
    try: js = c.get(u).text
    except Exception: continue
    name = u.rsplit('/', 1)[1]
    for kw in ("ondemand", "getClientTransactionId", "rweb_client_transaction_id_enabled"):
        for p in [m.start() for m in re.finditer(kw, js)][:2]:
            print(f"{name} [{kw}]", js[max(0, p-300): p+300].replace("\n", " "))
    # where is Wt (the generator) defined in the entry file
    if "getClientTransactionId:(e,t)=>" in js:
        g = re.search(r"getClientTransactionId:\(e,t\)=>(\w+)\(", js).group(1)
        for m in list(re.finditer(r"(?:function |[,;{ ]|var |let |const )" + re.escape(g) + r"(?:=|\()", js))[:3]:
            print(f"{name} DEF {g}:", js[m.start(): m.start()+700].replace("\n", " "))
        imp = re.search(r"import\{[^}]*\b" + g + r"\b[^}]*\}from[\"'`]([^\"'`]+)", js)
        print("import of", g, imp and imp.group(0)[:300])
    base = u.rsplit("/", 1)[0]
    for r in re.findall(r'["\']((?:\.{0,2}/)?(?:[\w-]+/)*[\w.-]+\.js)["\']', js):
        full = r if r.startswith("http") else base + "/" + r.split("/")[-1]
        if "abs.twimg.com" in full and full not in seen:
            seen.add(full); queue.append(full)
print("files", len(seen))
