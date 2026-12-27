# akbknight.github.io

My site, at [akbknight.github.io](https://akbknight.github.io). It's plain HTML, CSS and JavaScript, with no framework and nothing to install in the browser.

![The top of the front page](site/brand/banner-day.png)

- `content.json` holds every fact on the site: jobs, projects, the log of finished work.
- `designs/` holds one folder per design. A design is a page template and a stylesheet. It has no facts of its own.
- `tools/build_site.py` puts the two together in `site/`, which is what gets served.
- `tools/build_map.py` and `tools/build_pay.py` make the data behind the map and the job title lookup.

I change the design on Sundays. Older ones are rebuilt from the same `content.json` under `site/past/`, so they stay up to date.

## The pay lookup

Before an employer can hire someone on an H-1B visa, it files the job title and the pay with the Labor Department. The lookup uses the filings decided from April to September 2026.

| Step | Filings |
|---|---|
| H-1B filings in the two files | 342,052 |
| Certified and full time | 307,920 |
| Kept after dropping 22 with impossible pay | 307,898 |
| Filed under one of the 1,130 titles you can look up | 166,153 |
| Placed on the map | 307,105 |

- Hourly, weekly, two-week and monthly pay is turned into yearly pay.
- A filing is dropped if its pay works out to more than 20 times the local wage on the same form. Of those 22, 19 are a yearly salary typed as an hourly or weekly rate. My first cutoff was 8 times, and it threw out real surgeons and oncologists.
- A title needs at least 20 filings from at least 3 employers.
- Spelling, capitals and endings like LLC don't split a title or an employer.

What it can't tell you: the pay is what the employer wrote on the form, not what anyone was paid. A filing isn't a visa, and one filing can cover several workers.

## The map

The lower 48 states are cut into 1,483 six-sided tiles, 80 km from middle to middle, on an equal-area projection so every tile covers the same ground. A filing lands on a tile by the ZIP code of the workplace (300,020 of them). When the Census Bureau has no area for that ZIP, I use the middle of the county (7,085). The 793 filings in Alaska, Hawaii and the territories aren't drawn.

A tower's height is the square root of its number of filings, or the big cities would hide everything else. Its color is the middle offer.

The browser draws it on a canvas, in [`site/map.js`](site/map.js). There's no map library.

## Rebuild it

Download `LCA_FY2026_Q3.xlsx` and `LCA_FY2026_Q4.xlsx` from the [Labor Department](https://www.dol.gov/agencies/eta/foreign-labor/performance) into a folder called `data`. Add `cb_2023_us_state_20m.zip`, `2023_Gaz_zcta_national.zip` and `2023_Gaz_counties_national.zip` from the Census Bureau. Then:

```
pip install -r tools/requirements.txt
python tools/pay_columns.py data
python tools/build_pay.py data site/pay-data.js
python tools/build_map.py data site/map-data.js
python tools/build_site.py
```

Check it before it goes live:

```
python -m pytest tools
python tools/check_site.py          every fact is there, every link and picture exists
python tools/look.py pictures       opens it in a browser at five sizes, day and night
python tools/go_live.py --next      Sundays: the three checks, then the next design goes up
```

All the counting is in [`tools/pay.sql`](tools/pay.sql).

The version before December 2026 was a Next.js app. It's still in the commit history.
