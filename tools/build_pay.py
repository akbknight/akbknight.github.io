"""Build pay-data.js, the file behind the job title lookup on the front page.

Usage: python build_pay.py <folder with pay_q3.parquet and pay_q4.parquet> <output file>

The two Parquet files are the Labor Department's quarterly LCA files with only the columns
that pay.sql needs. All the counting is in pay.sql.
"""
import json
import sys
from pathlib import Path

import duckdb

HERE = Path(__file__).parent
STEPS = 53                  # columns in the chart; the last one collects everything above the scale
NARROW = (40_000, 5_000)    # lowest pay and step: runs to $300,000
WIDE = (20_000, 15_000)     # runs to $800,000
WIDE_FROM = 300_000         # a title gets the wide scale if one offer in ten is at or above this


def connect(source):
    """Run pay.sql over a relation that has the Labor Department's column names."""
    db = duckdb.connect()
    db.execute(f"create view filings as select * from {source}")
    db.execute((HERE / "pay.sql").read_text(encoding="utf-8-sig"))
    return db


def scale_for(p90):
    return WIDE if p90 >= WIDE_FROM else NARROW


def stack(values, scale=NARROW):
    """Count dots per step. The two end steps collect everything beyond them."""
    low, step = scale
    counts = [0] * STEPS
    for value in values:
        counts[max(0, min(STEPS - 1, int((value - low) // step)))] += 1
    first = next(i for i, n in enumerate(counts) if n)
    last = max(i for i, n in enumerate(counts) if n)
    return [first, *counts[first:last + 1]]


def build(db):
    dots, places, employers = {}, {}, {}
    for title, pay in db.execute("select title, pay from dots").fetchall():
        dots.setdefault(title, []).append(pay)
    for title, *rest in db.execute("select * from places order by title, filings desc, state").fetchall():
        places.setdefault(title, []).append(rest)
    for title, *rest in db.execute("select * from top_employers order by title, filings desc, employer").fetchall():
        employers.setdefault(title, []).append(rest)
    names = [c[0] for c in db.execute("select * from totals").description]
    totals = dict(zip(names, db.execute("select * from totals").fetchone()))
    rows = db.execute("select * from titles order by filings desc, title").fetchall()
    return {"totals": totals, "narrow": NARROW, "wide": WIDE, "wideFrom": WIDE_FROM,
            "titles": [[*row, stack(dots[row[0]], scale_for(row[7])), places.get(row[0], []), employers[row[0]]] for row in rows]}


def main():
    folder, out = Path(sys.argv[1]).as_posix(), Path(sys.argv[2])
    data = build(connect(f"read_parquet(['{folder}/pay_q3.parquet', '{folder}/pay_q4.parquet'])"))
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    out.write_text(f"const PAY = {text};\n", encoding="utf-8")
    print(json.dumps(data["totals"]), "|", round(out.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
