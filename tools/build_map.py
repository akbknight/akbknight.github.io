"""Build map-data.js: the U.S. as a board of six-sided tiles, with what employers offered on each one.

Usage: python build_map.py <folder with the pay and Census files> <output file>

Places come from the ZIP code on each filing, or from its county when the Census Bureau has no area for that ZIP.
Census files (www2.census.gov): cb_2023_us_state_20m.zip, 2023_Gaz_zcta_national.zip, 2023_Gaz_counties_national.zip
"""
import json
import math
import sys
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

import shapefile
from shapely import STRtree, transform
from shapely.geometry import Polygon, shape

from build_pay import connect, scale_for, stack

SPACING = 80.0                    # km from the middle of one tile to the next
CORNER = SPACING / math.sqrt(3)
AWAY = {"AK", "HI", "PR", "GU", "VI", "MP", "AS"}   # not drawn


def albers(lon, lat):
    """Equal-area projection of the lower 48 states, in km, so every tile covers the same ground."""
    rad, r = math.radians, 6371.0
    n = (math.sin(rad(29.5)) + math.sin(rad(45.5))) / 2
    c = math.cos(rad(29.5)) ** 2 + 2 * n * math.sin(rad(29.5))
    rho = lambda at: r * math.sqrt(c - 2 * n * math.sin(rad(at))) / n
    a = n * rad(lon + 96)
    return rho(lat) * math.sin(a), rho(37.5) - rho(lat) * math.cos(a)


def tile(x, y):
    """The tile a point falls in, as (column, row). Odd rows sit half a tile to the right."""
    q, r = (x * math.sqrt(3) / 3 - y / 3) / CORNER, (y * 2 / 3) / CORNER
    a, b, c = round(q), round(r), round(-q - r)
    da, db, dc = abs(a - q), abs(b - r), abs(c + q + r)
    if da > db and da > dc: a = -b - c
    elif db > dc: b = -a - c
    return a + (b - (b & 1)) // 2, b


def middle(col, row):
    return SPACING * (col + (row & 1) / 2), CORNER * 1.5 * row


def outline(col, row):
    x, y = middle(col, row)
    return Polygon([(x + CORNER * math.sin(k * math.pi / 3), y + CORNER * math.cos(k * math.pi / 3)) for k in range(6)])


def county_key(name):
    name = " ".join((name or "").upper().replace(".", "").replace("SAINT ", "ST ").split())
    for end in (" COUNTY", " PARISH", " CITY", " BOROUGH", " MUNICIPALITY"):
        name = name.removesuffix(end)
    return name


def table(path, encoding="utf-8"):
    import io, zipfile
    with zipfile.ZipFile(path) as z:
        lines = io.TextIOWrapper(z.open(z.namelist()[0]), encoding).read().splitlines()
    head = [h.strip() for h in lines[0].split("\t")]
    return [dict(zip(head, [c.strip() for c in line.split("\t")])) for line in lines[1:]]


def land(path):
    """Tiles that are at least 40% land, each with the state that covers most of it."""
    states = []
    with shapefile.Reader(str(path)) as reader:
        for item in reader.iterShapeRecords():
            if item.record["STUSPS"] not in AWAY:
                states.append((item.record["STUSPS"], transform(shape(item.shape.__geo_interface__), lambda xy: [albers(*p) for p in xy]).buffer(0)))
    tree, tiles = STRtree([s for _, s in states]), {}
    for row in range(-30, 30):
        for col in range(-40, 40):
            hexagon = outline(col, row)
            parts = {states[i][0]: states[i][1].intersection(hexagon).area for i in tree.query(hexagon)}
            if sum(parts.values()) >= 0.4 * hexagon.area:
                tiles[col, row] = max(parts, key=parts.get)
    return tiles


def shades(tiles):
    """Give neighbouring states different shades, with as few as possible."""
    near = defaultdict(set)
    for (c, r), s in tiles.items():
        for c2, r2 in ((c + 1, r), (c + (r & 1), r + 1), (c + (r & 1) - 1, r + 1)):
            other = tiles.get((c2, r2))
            if other and other != s: near[s].add(other); near[other].add(s)
    out = {}
    for s in sorted(set(tiles.values()), key=lambda s: (-len(near[s]), s)):
        out[s] = next(k for k in range(9) if k not in {out.get(n) for n in near[s]})
    return out


def city_name(name):
    small = {"Of": "of", "And": "and"}
    return " ".join(small.get(w, w) for w in name.replace(".", "").title().split())


def everything(db):
    """One row for all filings together, in the same shape as a title in pay-data.js."""
    marks = db.execute("select count(*), count(distinct employer_id), " + ", ".join(f"round(quantile_cont(pay, {q}))::int" for q in (.1, .25, .5, .75, .9)) + " from kept").fetchone()
    dots, = db.execute("select quantile_cont(pay, [ (i + 0.5) / 100 for i in range(100) ]) from kept").fetchone()
    places = db.execute("select state, count(*), round(median(pay))::int from kept where state is not null group by state order by 2 desc, 1 limit 6").fetchall()
    employers = db.execute("select mode(employer), count(*), round(median(pay))::int from kept group by employer_id order by 2 desc, 1 limit 6").fetchall()
    return ["all jobs", *marks, stack(dots, scale_for(marks[-1])), places, employers]


def build(db, folder):
    folder = Path(folder)
    zips = {z["GEOID"]: tile(*albers(float(z["INTPTLONG"]), float(z["INTPTLAT"]))) for z in table(folder / "2023_Gaz_zcta_national.zip")}
    counties = {(c["USPS"], county_key(c["NAME"])): tile(*albers(float(c["INTPTLONG"]), float(c["INTPTLAT"])))
                for c in table(folder / "2023_Gaz_counties_national.zip")}
    tiles, how = land(folder / "cb_2023_us_state_20m.zip"), Counter()
    names, seen, whose = defaultdict(Counter), defaultdict(lambda: defaultdict(list)), defaultdict(Counter)
    for title, pay, state, city, county, zip_ in db.execute("select title, pay, state, city, county, zip from kept").fetchall():
        if state in AWAY: how["not drawn"] += 1; continue
        at = zips.get(zip_) or counties.get((state, county_key(county)))
        how["zip" if zip_ in zips else "county" if at else "no place"] += 1
        if not at: continue
        if city: names[at][city_name(city), state] += 1
        whose[at][state] += 1
        seen[None][at].append(pay)
        seen[title][at].append(pay)
    for at in names:                       # a coastal tile that is mostly water still counts if people work there
        tiles.setdefault(at, whose[at].most_common(1)[0][0])
    shade, order = shades(tiles), sorted(tiles, key=lambda t: (-t[1], t[0]))
    index, left, top = {t: i for i, t in enumerate(order)}, min(t[0] for t in order), max(t[1] for t in order)
    label = lambda t: f"{names[t].most_common(1)[0][0][0]}, {names[t].most_common(1)[0][0][1]}" if names.get(t) else 0
    flat = lambda spots: [v for t, pay in sorted(spots.items(), key=lambda s: -len(s[1])) for v in (index[t], len(pay), round(median(pay) / 1000))]
    wanted = [t for t, in db.execute("select title from titles order by filings desc, title").fetchall()]
    return {"placed": sum(how.values()) - how["no place"] - how["not drawn"], "states": sorted(shade), "shade": [shade[s] for s in sorted(shade)],
            "tiles": [[c - left, top - r, sorted(shade).index(tiles[c, r]), label((c, r))] for c, r in order],
            "odd": top & 1, "row": everything(db), "all": flat(seen[None]), "titles": [flat(seen[t]) for t in wanted]}, how


def main():
    folder, out = Path(sys.argv[1]).as_posix(), Path(sys.argv[2])
    data, how = build(connect(f"read_parquet(['{folder}/pay_q3.parquet', '{folder}/pay_q4.parquet'])"), folder)
    out.write_text(f"const MAP = {json.dumps(data, ensure_ascii=False, separators=(',', ':'))};\n", encoding="utf-8")
    print(dict(how), "|", len(data["tiles"]), "tiles |", max(data["shade"]) + 1, "shades |", round(out.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
