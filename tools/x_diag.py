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
    data, resp = await client.gql.user_by_screen_name("AncientSkiess")
    ct = client.client_transaction
    print("indices", ct.DEFAULT_ROW_INDEX, ct.DEFAULT_KEY_BYTES_INDICES)
    print("status", resp.status_code)
    res = (data or {}).get("data", {}).get("user", {}).get("result", {}) if isinstance(data, dict) else {}
    print("got user:", bool(res), "errors:", (data or {}).get("errors") if isinstance(data, dict) else str(data)[:300])

asyncio.run(main())
