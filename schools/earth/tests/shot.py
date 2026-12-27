"""A full-page picture of a local HTML file. Usage: python3 tests/shot.py /abs/page.html out.png [width]"""
import sys, asyncio
from playwright.async_api import async_playwright
async def main(src, out, w):
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': int(w), 'height': 900})
        await pg.goto('file://' + src)
        await pg.screenshot(path=out, full_page=True)
        await b.close()
asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 1500))
