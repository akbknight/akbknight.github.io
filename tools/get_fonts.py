"""Keep the fonts in the site instead of loading them from Google, so a page never waits for somebody else's server.

python tools/get_fonts.py      downloads what FONTS lists into site/fonts/ and writes site/fonts/fonts.css

A page gets them with <link rel="stylesheet" href="{{ 'fonts/fonts.css' | at }}">. The browser only downloads the ones a page uses.
A new design adds its font here. Only take fonts under the SIL Open Font License: its text goes next to the files.
"""
import re
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "site/fonts"
FONTS = {  # name in the google/fonts repository: what to ask Google for
    "nationalpark": "National+Park:wght@600;800",
    "publicsans": "Public+Sans:wght@400;600;800",
    "sofiasansextracondensed": "Sofia+Sans+Extra+Condensed:wght@700;900",
    "sourceserif4": "Source+Serif+4:opsz,wght@8..60,400;8..60,600",
}
BROWSER = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"}  # without one, Google sends old formats


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=BROWSER), timeout=60) as r:
        return r.read()


def main():
    OUT.mkdir(exist_ok=True)
    rules = ["/* Made by tools/get_fonts.py. Every font here is under the SIL Open Font License, see the OFL files. */"]
    for name, ask in FONTS.items():
        css = get(f"https://fonts.googleapis.com/css2?family={ask}&display=swap").decode()
        files = {}
        for block in re.findall(r"/\* latin \*/\s*(@font-face \{.*?\})", css, re.S):
            url = re.search(r"url\((https://[^)]+\.woff2)\)", block)[1]
            if url not in files:
                files[url] = f"{name}{'-' + str(len(files) + 1) if files else ''}.woff2"
                (OUT / files[url]).write_bytes(get(url))
            rules.append(re.sub(r"\s+", " ", block.replace(url, files[url])))
        text = get(f"https://raw.githubusercontent.com/google/fonts/main/ofl/{name}/OFL.txt")
        assert b"SIL OPEN FONT LICENSE" in text.upper(), name
        (OUT / f"OFL-{name}.txt").write_bytes(text)
        print(name, {f: round((OUT / f).stat().st_size / 1024) for f in files.values()}, "KB")
    (OUT / "fonts.css").write_text("\n".join(rules) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
