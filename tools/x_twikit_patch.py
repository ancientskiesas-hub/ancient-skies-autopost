"""Patches for twikit 2.3.3 so it keeps working with X's website.

X client-transaction-id: twikit reads its KEY_BYTE indices from X's old "ondemand.s" script.
In Dec 2026 X moved x.com to a new build ("x-web"), and that file no longer exists. The same
indices now live in a small dynamically imported chunk:
  x.com page -> x-web/entry-client-*.js -> assets/startup-dynamic-*.js
  -> import(`./<hash>.js`).then(e=>e.default())  (the chunk that builds x-client-transaction-id)
This finds that chunk and reads the indices from it, falling back to the old ondemand.s lookups.
"""
import re
from urllib.parse import urljoin

from twikit.x_client_transaction import transaction as tx

_ENTRY_RE = re.compile(r'https://abs\.twimg\.com/x-web/x-web/entry-client[\w-]*\.js')
_PAGE_JS_RE = re.compile(r'https://abs\.twimg\.com/[\w./-]+\.js')
_IMPORT_RE = re.compile(r"""from\s*["'`]([^"'`]+\.js)["'`]""")
_DYN_RE = re.compile(r"import\(`([^`]+\.js)`\)\.then\(e=>e\.default\(\)\)")
_INDEX_RE = re.compile(r""",(\d+):["']ondemand\.s["']""")
_OLD_RE = re.compile(r"""['"]ondemand\.s['"]:\s*['"](\w*)['"]""")


async def _get(session, url, headers):
    r = await session.request(method="GET", url=url, headers=headers)
    return str(r.text)


def _indices(js):
    return [int(m.group(2)) for m in tx.INDICES_REGEX.finditer(js)]


async def _xweb_indices(page, session, headers):
    mods = []
    # Dec 31, 2026: the page now lists startup-*.js files directly (no entry-client-*.js), so look at those first
    mods += [u for u in dict.fromkeys(_PAGE_JS_RE.findall(page)) if "startup-dynamic" in u]
    m = _ENTRY_RE.search(page)
    if m:
        entry = m.group(0)
        entry_js = await _get(session, entry, headers)
        # modules the entry imports statically; the transaction-id code sits in startup-dynamic-*
        found = [urljoin(entry, p) for p in dict.fromkeys(_IMPORT_RE.findall(entry_js))]
        found.sort(key=lambda u: "startup-dynamic" not in u)
        mods += [u for u in found if u not in mods]
    if not mods:
        return []
    for mod_url in mods[:8]:
        mod = await _get(session, mod_url, headers)
        if "x-client-transaction-id" not in mod:
            continue
        for rel in dict.fromkeys(_DYN_RE.findall(mod)):
            ind = _indices(await _get(session, urljoin(mod_url, rel), headers))
            if len(ind) >= 2:
                return ind
    return []


async def _ondemand_indices(page, session, headers):
    filename = None
    m = _INDEX_RE.search(page)
    if m:
        h = re.search(r',{}:"([0-9a-f]+)"'.format(m.group(1)), page)
        filename = h.group(1) if h else None
    if not filename:
        m = _OLD_RE.search(page)
        filename = m.group(1) if m else None
    if not filename:
        return []
    url = f"https://abs.twimg.com/responsive-web/client-web/ondemand.s.{filename}a.js"
    return _indices(await _get(session, url, headers))


async def get_indices(self, home_page_response, session, headers):
    response = self.validate_response(home_page_response) or self.home_page_response
    page = str(response)
    indices = []
    for finder in (_xweb_indices, _ondemand_indices):
        try:
            indices = await finder(page, session, headers)
        except Exception as e:  # keep trying the other route
            print(f"transaction-id lookup ({finder.__name__}) failed: {type(e).__name__}: {e}")
        if indices:
            break
    if not indices:
        raise Exception("Couldn't get KEY_BYTE indices")
    return indices[0], indices[1:]


def get_frames(self, response=None):
    """The new page also has <style id="loading-x-anim-css"> and <div id="loading-x-anim-svgs">,
    which the old [id^='loading-x-anim'] selector picks up first. Only take the four SVG frames."""
    response = self.validate_response(response) or self.home_page_response
    frames = response.select("svg[id^='loading-x-anim-']")
    return frames or response.select("[id^='loading-x-anim']")


_orig_migration = tx.handle_x_migration


async def handle_x_migration_anon(session, headers):
    """Dec 25, 2026: with the login cookies, x.com now returns an app shell with no loading-animation SVGs
    (diag: 'all anim ids: []'), so the transaction id can't be built. The build-wide key/frames are the same on
    the public page, so read them from a cookie-less request."""
    import httpx
    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=30) as anon:
            page = await _orig_migration(anon, headers)
        if page.select("svg[id^='loading-x-anim-']"):
            return page
        print("anonymous x.com page had no animation frames; using the logged-in page")
    except Exception as e:
        print(f"anonymous x.com lookup failed ({type(e).__name__}: {e}); using the logged-in page")
    return await _orig_migration(session, headers)


def apply():
    tx.handle_x_migration = handle_x_migration_anon
    tx.ClientTransaction.get_indices = get_indices
    tx.ClientTransaction.get_frames = get_frames
