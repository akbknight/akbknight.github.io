"""Open the built site in Edge at four sizes, day and night, and look for trouble.

python tools/look.py <folder for pictures> [page, default site/index.html]
python tools/look.py --brand              remake the share card and the day and night banners from site/index.html

Exit code 1 if a page logs an error, scrolls sideways, prints text over text, or the lookup, the game or the map don't work.
Needs: pip install playwright pillow   (it uses the Edge that comes with Windows)
"""
import asyncio
import functools
import http.server
import io
import sys
import threading
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
SIZES = {"phone": (390, 844), "small-phone": (360, 740), "tablet": (820, 1100), "laptop": (1366, 768), "wide": (1920, 1080)}

OVERLAPS = """() => {
  const pen = document.createElement('canvas').getContext('2d'), boxes = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, el = node.parentElement;
    if (!node.textContent.trim() || el.closest('script,style,[hidden],[aria-hidden=true],[data-moves]')) continue;
    const css = getComputedStyle(el);
    if (css.visibility === 'hidden' || css.opacity === '0') continue;
    pen.font = css.font; const ink = pen.measureText(node.textContent); // the letters themselves, not the tall box around them
    const over = Math.max(3, ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent), under = Math.max(3, ink.fontBoundingBoxDescent - ink.actualBoundingBoxDescent);
    const range = document.createRange(); range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2) boxes.push([r.left, r.top + over, r.right, r.bottom - under, node.textContent.trim().slice(0, 30), node]);
  }
  const bad = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, b] = [boxes[i], boxes[j]], w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
    if (w > 3 && h > 3 && a[5] !== b[5]) bad.push(a[4] + ' | ' + b[4]);
  }
  return [...new Set(bad)].slice(0, 8);
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # with the usual 5, four pages loading at once now and then got a refusal


def serve():
    server = Server(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}/"


async def visit(browser, url, out, size, sky, turn):
    async with turn:
        w, h = SIZES[size]
        page, said = await browser.new_page(viewport={"width": w, "height": h}, reduced_motion="reduce"), []
        page.on("pageerror", lambda e: said.append(f"error: {e}"))
        page.on("console", lambda m: m.type == "error" and "open-meteo" not in m.text and said.append(f"console: {m.text}"))
        await page.goto(f"{url}?sky={sky}", wait_until="load")
        await page.evaluate("document.fonts.ready.then(() => 1)")
        await page.wait_for_timeout(400)
        if (wide := await page.evaluate("document.documentElement.scrollWidth - innerWidth")) > 0: said.append(f"{wide}px too wide")
        said += [f"text over text: {pair}" for pair in await page.evaluate(OVERLAPS)]
        if small := await page.evaluate("[...document.querySelectorAll('body *')].filter(e => e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13).length"):
            said.append(f"{small} pieces of text under 13px")
        await page.screenshot(path=out / f"{size}-{sky}-top.jpg", quality=80, type="jpeg")
        if sky == "day":
            if await page.locator("#title").count():
                await page.fill("#title", "data analyst"); await page.press("#title", "Enter"); await page.wait_for_timeout(200)
                answer = await page.inner_text(".answer")
                if "data analyst" not in answer or "$" not in answer: said.append("the job title lookup gave no answer")
            if await page.locator("#game button").count():
                await page.locator("#game button").first.click()
                if await page.locator("#game .win").count() != 1: said.append("the game showed no winner")
            if await page.locator("#board").count() and await page.evaluate("new Set(document.getElementById('board').getContext('2d').getImageData(0, 0, 600, 300).data).size") < 20:
                said.append("the map is blank")
            await page.evaluate("Promise.all([...document.images].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })).then(() => 1)")
            await page.screenshot(path=out / f"{size}-all.jpg", quality=70, type="jpeg", full_page=True)
        await page.close()
        return size, sky, said


async def look(browser, url, out):
    turn = asyncio.Semaphore(4)  # four pages at a time is quick and still easy on the memory
    results = await asyncio.gather(*(visit(browser, url, out, size, sky, turn) for size in SIZES for sky in ("day", "night")))
    for size, sky, said in results:
        print("WRONG" if said else "ok   ", size, sky, *("\n       " + s for s in said))
    return sum(len(said) for *_, said in results)


async def brand(browser, url):
    """Pictures of the current design for link previews and for the GitHub profile."""
    hide = "nav, .top, .links, #finder, .legend, #spot, #pause { display: none !important } .band { padding-bottom: 38px !important }"
    fill = "const sea = document.querySelector('.sea'); if (sea) sea.style.height = innerHeight - sea.getBoundingClientRect().top + 'px'"
    for name, w, h, sky, scale in (("card", 1200, 630, "day", 1), ("banner-day", 1280, 640, "day", 1.5), ("banner-night", 1280, 640, "night", 1.5)):
        page = await browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale, reduced_motion="reduce")
        await page.goto(f"{url}?sky={sky}", wait_until="load")
        await page.add_style_tag(content=hide + (" .lead { display: none }" if name != "card" else ""))
        await page.evaluate("document.fonts.ready.then(() => 1)")
        await page.evaluate(fill)
        await page.wait_for_timeout(500)
        picture = Image.open(io.BytesIO(await page.screenshot())).convert("RGB")
        picture.quantize(200, dither=Image.Dither.NONE).save(ROOT / "site/brand" / f"{name}.png", optimize=True)
        print(name, picture.size, round((ROOT / "site/brand" / f"{name}.png").stat().st_size / 1024), "KB")
        await page.close()


async def main():
    base = serve()
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="msedge")
        if sys.argv[1:] == ["--brand"]:
            await brand(browser, base + "site/index.html")
            return 0
        out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
        wrong = await look(browser, base + (sys.argv[2] if len(sys.argv) > 2 else "site/index.html"), out)
        print(wrong, "problems")
        return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
