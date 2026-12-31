"""Anonymous check of the transaction-id key lookup (no secrets)."""
import asyncio, sys, pathlib, httpx
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import x_twikit_patch
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
async def main():
    async with httpx.AsyncClient(follow_redirects=True, timeout=30) as c:
        h = {"User-Agent": UA}
        page = (await c.get("https://x.com", headers=h)).text
        class S:
            async def request(self, method, url, headers): return await c.request(method, url, headers=headers)
        ind = await x_twikit_patch._xweb_indices(page, S(), h)
        print("INDICES FOUND:", ind)
asyncio.run(main())
