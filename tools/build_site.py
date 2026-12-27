"""Build the site from content.json and the designs.

python tools/build_site.py             the newest live design goes to site/, older ones to site/past/
python tools/build_site.py 02-paper    a design that isn't live yet goes to preview/, to look at first

Facts live in content.json only. A design is a folder with page.html, style.css and, if it needs one, page.js.
A design goes live by getting a "live" date in designs/designs.json.
"""
import json
import shutil
import sys
from datetime import date
from pathlib import Path

from jinja2 import Environment, StrictUndefined

ROOT = Path(__file__).resolve().parent.parent


def day(iso):
    d = date.fromisoformat(iso)
    return f"{d:%B} {d.day}, {d.year}"


def render(design, out, base, content, past, past_page, where):
    """Write one design into the folder `out`. `base` is the way back to site/ from there, `where` the folder of each live design."""
    env = Environment(autoescape=True, undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)
    env.filters["day"] = day
    env.filters["at"] = lambda href: href if ":" in href or href.startswith(("#", "/")) else base + href
    source = ROOT / "designs" / design["folder"]
    page = env.from_string((source / "page.html").read_text(encoding="utf-8"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page.render(c=content, design=design, past=past, past_page=past_page, where=where) + "\n", encoding="utf-8", newline="\n")
    for name in ("style.css", "page.js"):
        if (source / name).exists():
            shutil.copyfile(source / name, out / name)
        elif (out / name).exists():
            (out / name).unlink()


def main():
    content = json.loads((ROOT / "content.json").read_text(encoding="utf-8"))
    content["log"].sort(key=lambda e: e["date"], reverse=True)
    designs = json.loads((ROOT / "designs/designs.json").read_text(encoding="utf-8"))
    for number, d in enumerate(designs, 1):
        d["number"] = number
    live = [d for d in designs if d["live"]]
    where = {d["folder"]: "./" if d is live[-1] else f"past/{d['folder']}/" for d in live}
    if len(sys.argv) > 1:
        draft = next(d for d in designs if d["folder"] == sys.argv[1])
        render({**draft, "live": draft["live"] or date.today().isoformat()}, ROOT / "preview" / draft["folder"], "../../site/", content, live[::-1], False, where)
        print("draft:", ROOT / "preview" / draft["folder"])
        return
    render(live[-1], ROOT / "site", "", content, live[-2::-1], False, where)
    for d in live[:-1]:
        render(d, ROOT / "site/past" / d["folder"], "../../", content, [p for p in live[::-1] if p is not d], True, where)
    print("live:", live[-1]["folder"], "| past:", [d["folder"] for d in live[:-1]])


if __name__ == "__main__":
    main()
