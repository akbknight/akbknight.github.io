"""python -m pytest tools   (the last test needs site/map-data.js and site/pay-data.js)"""
import json
import math
from pathlib import Path

import pytest

from build_map import CORNER, SPACING, albers, city_name, county_key, middle, outline, tile

SITE = Path(__file__).resolve().parent.parent / "site"


def test_a_tile_contains_its_own_middle_and_points_near_it():
    for col in range(-12, 13):
        for row in range(-12, 13):
            x, y = middle(col, row)
            assert tile(x, y) == (col, row)
            for a in range(0, 360, 30):
                assert tile(x + .49 * SPACING * math.cos(math.radians(a)), y + .49 * SPACING * math.sin(math.radians(a))) == (col, row)


def test_tiles_cover_the_ground_without_gaps():
    assert outline(0, 0).area == pytest.approx(SPACING * CORNER * 1.5)
    assert outline(0, 0).intersection(outline(1, 0)).area == pytest.approx(0, abs=1e-6)
    assert outline(0, 0).distance(outline(1, 0)) == pytest.approx(0, abs=1e-6)


def test_projection_against_known_distance():
    # New York City to Los Angeles is about 3,936 km along the ground
    (a, b), (c, d) = albers(-74.006, 40.713), albers(-118.244, 34.052)
    assert math.hypot(a - c, b - d) == pytest.approx(3936, rel=.02)


def test_names():
    assert county_key("St. Louis County") == county_key("SAINT LOUIS")
    assert city_name("ISLE OF PALMS") == "Isle of Palms"


def read(name):
    return json.loads((SITE / name).read_text(encoding="utf-8").split("=", 1)[1].rstrip().rstrip(";"))


@pytest.mark.skipif(not (SITE / "map-data.js").exists(), reason="not built")
def test_the_two_data_files_agree():
    board, pay = read("map-data.js"), read("pay-data.js")
    assert len(board["titles"]) == len(pay["titles"])
    assert sum(board["all"][1::3]) == board["placed"] <= board["row"][1] == pay["totals"]["kept"]
    for spots, title in zip(board["titles"], pay["titles"]):
        assert sum(spots[1::3]) <= title[1], title[0]
        assert len(set(spots[::3])) == len(spots) // 3
    assert any(t[3] == "Washington, DC" for t in board["tiles"])
