"""Check the patched transaction-id lookup with one read-only request (looks up our own profile).
Uses the login cookies from the secrets; prints no cookie values and posts nothing."""
import asyncio, os, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import x_twikit_patch
x_twikit_patch.apply()
from twikit import Client


async def main():
    client = Client("en-US")
    client.set_cookies({"auth_token": os.environ["X_AUTH_TOKEN"], "ct0": os.environ["X_CT0"]})
    import bs4
    from twikit.x_client_transaction import transaction as _tx
    handle_x_migration = _tx.handle_x_migration
    page = await handle_x_migration(client.http, {"User-Agent": client._user_agent, "Referer": "https://x.com"})
    for f in page.select("svg[id^='loading-x-anim-']")[:1]:
        print("frame", f.get("id"), "children:", [c.name for c in f.children])
        kids = [c for c in f.children if isinstance(c, bs4.Tag)]
        if kids:
            print(" first child", kids[0].name, "-> children:", [(c.name, (c.get("d") or "")[:60]) for c in kids[0].children if isinstance(c, bs4.Tag)])
    print("all anim ids:", [(t.name, t.get("id")) for t in page.select("[id^='loading-x-anim']")][:8])
    data, resp = await client.gql.user_by_screen_name("AncientSkiess")
    ct = client.client_transaction
    print("indices", ct.DEFAULT_ROW_INDEX, ct.DEFAULT_KEY_BYTES_INDICES)
    print("status", resp.status_code)
    res = (data or {}).get("data", {}).get("user", {}).get("result", {}) if isinstance(data, dict) else {}
    print("got user:", bool(res), "errors:", (data or {}).get("errors") if isinstance(data, dict) else str(data)[:300])

asyncio.run(main())
