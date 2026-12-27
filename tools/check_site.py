"""Check every built page: facts all there, links and pictures exist, nothing on it that shouldn't be.

python tools/check_site.py [folder ...]     default: site and preview. Exit code 1 if anything fails.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import unquote

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
squash = lambda text: re.sub(r"\s+", "", text)
strip = lambda html: BeautifulSoup(html, "html.parser").get_text(" ")


def facts(c):
    yield from (c["name"], c["lead"], c["pay_intro"], c["projects_intro"], c["map_note"], c["email"])
    yield from (strip(c[k]) for k in ("outside", "source"))
    for j in c["jobs"]:
        yield from (j["place"], j["role"], j["when"], *j["did"])
    yield from c["school"]
    for p in c["projects"]:
        yield from (p["title"], strip(p["text"]), p["caption"], *(b["label"] for b in p["bars"]), *(b["value"] for b in p["bars"]))
    for e in c["log"]:
        yield from (e["title"], e["text"])
    yield from (f["name"] for f in c["photos"])


def check(page, c, private):
    raw = page.read_text(encoding="utf-8")
    soup = BeautifulSoup(raw, "html.parser")
    for tag in soup(["script", "style"]):
        tag.extract()
    text = squash(soup.get_text(" "))
    for fact in facts(c):
        if squash(fact) not in text:
            yield f"missing: {fact[:80]}"
    here = {a.get("href", "") for a in soup("a")}
    for name, href in [*c["links"], *(l for p in c["projects"] for l in p["links"])]:
        if not any(h.endswith(href) for h in here):
            yield f"missing link: {name} {href}"
    ids = Counter(e["id"] for e in soup.select("[id]"))
    yield from (f"id used twice: {i}" for i, n in ids.items() if n > 1)
    full = BeautifulSoup(raw, "html.parser")
    for e in full.select("[href], [src]"):
        link = e.get("href") or e.get("src")
        if link.startswith("#"):
            if link[1:] not in ids: yield f"goes nowhere: {link}"
        elif ":" not in link and not link.startswith("//"):
            path = unquote(link.split("#")[0].split("?")[0])
            spot = ROOT / "site" / path.lstrip("/") if link.startswith("/") else page.parent / path
            if not (spot / "index.html" if spot.is_dir() else spot).exists(): yield f"file not found: {link}"
    yield from (f"picture without a description: {i.get('src')}" for i in soup("img") if not i.get("alt"))
    if len(soup("h1")) != 1: yield "needs exactly one h1"
    if not full.title or not full.select_one("meta[name=description]") or not full.select_one("meta[name=viewport]"): yield "title, description or viewport is missing"
    for bad, why in ((r"[\u2014\u2018\u2019\u201c\u201d]", "long dash or curly quote"), (r"\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b", "phone number"),
                     (r"\bF-1\b|\bOPT\b|visa status|need(s)? sponsorship", "visa status"), (r"\{\{|\{%|undefined|lorem", "leftover from the template")):
        for m in re.finditer(bad, soup.get_text(" ") + " " + " ".join(i.get("alt", "") for i in soup("img"))):
            yield f"{why}: {m[0]!r}"
    for word in private:
        if word.lower() in raw.lower(): yield "a word from private-words.txt"


def main():
    c = json.loads((ROOT / "content.json").read_text(encoding="utf-8"))
    words = ROOT / "private-words.txt"      # never committed
    private = [w.strip() for w in words.read_text(encoding="utf-8").splitlines() if w.strip()] if words.exists() else []
    folders = [Path(a) for a in sys.argv[1:]] or [ROOT / "site", ROOT / "preview"]
    pages = [p for f in folders if f.exists() for p in sorted(f.rglob("index.html")) if p.parent.name != "life"]
    wrong = 0
    for page in pages:
        found = list(check(page, c, private))
        wrong += len(found)
        print(("ok   " if not found else "WRONG"), page.relative_to(ROOT) if page.is_relative_to(ROOT) else page)
        for f in found: print("      ", f)
    print(f"{len(pages)} pages, {wrong} problems, {len(private)} private words checked")
    sys.exit(1 if wrong or not pages else 0)


if __name__ == "__main__":
    main()
