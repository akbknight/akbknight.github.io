"""Checks for pay.sql and build_pay.py on a small made-up table. Run: python -m pytest -q"""
import duckdb
import pytest

from build_pay import NARROW, WIDE, build, connect, scale_for, stack

COLUMNS = "case_number, case_status, visa_class, job_title, full_time_position, employer_name, worksite_state, wage_rate_of_pay_from, wage_unit_of_pay, prevailing_wage, pw_unit_of_pay, worksite_city, worksite_county, worksite_postal_code"


def row(n, title="Data Analyst", employer="Acme LLC", state="TX", pay="100000", unit="Year", local="90000",
        status="Certified", visa="H-1B", full="Y", city="Dallas", county="Dallas", zip="75201"):
    return (f"I-{n}", status, visa, title, full, employer, state, pay, unit, local, "Year", city, county, zip)


@pytest.fixture
def make(tmp_path):
    def run(rows):
        file = (tmp_path / "filings.parquet").as_posix()
        db = duckdb.connect()
        db.execute(f"create table t ({', '.join(c.strip() + ' varchar' for c in COLUMNS.split(','))})")
        db.executemany(f"insert into t values ({', '.join('?' * 14)})", rows)
        db.execute(f"copy t to '{file}' (format parquet)")
        return connect(f"read_parquet('{file}')")
    return run


def test_pay_is_yearly_whatever_the_unit(make):
    db = make([row(1, pay="50", unit="Hour"), row(2, pay="8000", unit="Month", local="90000"), row(3, pay="4000", unit="Bi-Weekly")])
    assert sorted(p for p, in db.execute("select pay from kept").fetchall()) == [96_000, 104_000, 104_000]


def test_only_certified_full_time_h1b_filings_count(make):
    db = make([row(1), row(2, status="Denied"), row(3, status="Certified - Withdrawn"), row(4, visa="E-3 Australian"), row(5, full="N")])
    assert db.execute("select case_number from kept").fetchall() == [("I-1",)]


def test_a_salary_typed_as_an_hourly_rate_is_dropped(make):
    db = make([row(1), row(2, pay="151000", unit="Hour")])
    assert db.execute("select case_number from kept").fetchall() == [("I-1",)]


def test_a_surgeon_at_ten_times_the_local_wage_is_kept(make):
    db = make([row(1, title="Cardiothoracic Surgeon", pay="750000", local="67454")])
    assert db.execute("select pay from kept").fetchall() == [(750_000,)]


def test_spelling_of_titles_and_employers_does_not_split_them(make):
    names = ["Google LLC", "GOOGLE LLC", "Google, L.L.C.", "Meta Platforms, Inc.", "Acme Corp"] * 4
    titles = ["Data Analyst", "DATA  ANALYST ", "data analyst", "Data analyst", "Data Analyst"] * 4
    data = build(make([row(i, title=t, employer=e) for i, (t, e) in enumerate(zip(titles, names))]))
    (title, filings, employers, *_), = data["titles"]
    assert (title, filings, employers) == ("data analyst", 20, 3)
    assert data["titles"][0][10][0][1] == 12  # all three spellings of Google


def test_a_title_needs_20_filings_from_3_employers(make):
    few = [row(i, title="rare job", employer=f"Shop {i % 5}") for i in range(19)]
    one = [row(100 + i, title="one shop job", employer="Shop") for i in range(30)]
    assert build(make(few + one))["titles"] == []


def test_dots_always_add_up_to_100(make):
    rows = [row(i, employer=f"Shop {i % 7}", pay=str(60_000 + 11_111 * i), local="60000") for i in range(37)]
    data = build(make(rows))
    assert sum(data["titles"][0][8][1:]) == 100


def test_stack_puts_the_ends_in_the_outer_steps():
    assert stack([10_000, 41_000, 44_999, 45_000]) == [0, 3, 1]
    assert stack([999_999, 300_000, 299_999]) == [51, 1, 2]
    assert stack([900_000, 800_000, 799_999], WIDE) == [51, 1, 2]


def test_high_paid_titles_get_the_wide_scale():
    assert scale_for(299_999) == NARROW
    assert scale_for(300_000) == WIDE
