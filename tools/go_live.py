"""Rebuild the site, check it, and send it to GitHub.

python tools/go_live.py            same design, newest facts from content.json
python tools/go_live.py --next     also switch to the next design that is waiting (the Sunday run does this)
  --local                          stop before the GitHub copy, to try things out
  --today 2027-01-03               pretend it is another day

If a check fails, the design that was live stays live and the exit code is 1.
Needs: pip install jinja2 beautifulsoup4 playwright pillow
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN = ROOT / "designs/designs.json"
GITHUB = ROOT.parent / "github"
GIT, BASH, GH = r"C:\Program Files\Git\cmd\git.exe", r"C:\Program Files\Git\bin\bash.exe", r"C:\Program Files\GitHub CLI\gh.exe"


def tool(name, *args):
    done = subprocess.run([sys.executable, str(ROOT / "tools" / name), *args], capture_output=True, text=True, encoding="utf-8")
    print(done.stdout.strip()); print(done.stderr.strip()[-1500:], end="")
    return done.returncode == 0


def commit(folder, words):
    git = lambda *a: subprocess.run([GIT, "-C", str(folder), *a], capture_output=True, text=True, encoding="utf-8")
    git("add", "-A")
    if not git("status", "--porcelain").stdout.strip(): return print(folder.name, "has nothing new")
    done = git("commit", "-m", f"{words}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
    print(folder.name, "committed" if done.returncode == 0 else done.stderr)


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument("--next", action="store_true"); ask.add_argument("--local", action="store_true")
    ask.add_argument("--today", default=date.today().isoformat())
    a = ask.parse_args()
    if not a.local and subprocess.run([GH, "auth", "status"], capture_output=True).returncode:
        print("NOT SIGNED IN TO GITHUB. Nothing was changed."); return 1
    before = PLAN.read_text(encoding="utf-8")
    designs, words = json.loads(before), "Add the newest work"
    waiting = [d for d in designs if not d["live"]]
    if a.next:
        newest = max(d["live"] for d in designs if d["live"])
        if not waiting: print("NO DESIGN IS WAITING. The current one stays. Build the next one from designs/queue.md.")
        elif newest >= a.today: print("The design already changed today.")
        else:
            waiting[0]["live"] = a.today
            words = f"New front page: {waiting[0]['name']}"
            PLAN.write_text("[\n" + ",\n".join(" " + json.dumps(d, ensure_ascii=False) for d in designs) + "\n]\n", encoding="utf-8", newline="\n")
    drafts = [d["folder"] for d in designs if (ROOT / "preview" / d["folder"]).is_dir()]  # they need the newest facts too
    with tempfile.TemporaryDirectory() as pictures:
        good = tool("build_site.py") and all(tool("build_site.py", d) for d in drafts) and tool("check_site.py") and tool("look.py", pictures)
    if not good:
        PLAN.write_text(before, encoding="utf-8", newline="\n")
        tool("build_site.py")
        print("A CHECK FAILED. The old design is back and nothing was sent."); return 1
    changed = PLAN.read_text(encoding="utf-8") != before
    if changed: tool("look.py", "--brand")        # the link preview and the profile picture show the new design
    print("Still waiting after this:", sum(1 for d in designs if not d["live"]))
    if a.local: return 0
    copy = GITHUB / "akbknight.github.io"
    for part in ("site", "tools", "designs"):
        shutil.copytree(ROOT / part, copy / part, dirs_exist_ok=True, ignore=shutil.ignore_patterns("__pycache__", ".pytest_cache"))
    for part in ("content.json", "README.md", ".gitignore"): shutil.copyfile(ROOT / part, copy / part)
    subprocess.run([sys.executable, str(GITHUB / "make_profile.py"), *(["--pictures"] if changed else [])], check=True)
    commit(copy, words); commit(GITHUB / "akbknight", "Update the newest work")
    sent = subprocess.run([BASH, str(GITHUB / "upload_all.sh").replace("\\", "/"), "upload"], capture_output=True, text=True, encoding="utf-8")
    print(sent.stdout.strip(), sent.stderr.strip()[-500:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
