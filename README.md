# akbknight.github.io

My site, at [akbknight.github.io](https://akbknight.github.io). It's plain HTML, CSS and JavaScript, and nothing has to be built before it's published.

- `site/` is what gets served.
- `tools/` makes the data behind the job title lookup.

## The pay lookup

Before an employer can hire someone on an H-1B visa, it files the job title and the pay with the Labor Department. The lookup uses the filings decided from April to September 2026.

| Step | Filings |
|---|---|
| H-1B filings in the two files | 342,052 |
| Certified and full time | 307,920 |
| Kept after dropping 22 with impossible pay | 307,898 |
| Filed under one of the 1,130 titles you can look up | 166,153 |

- Hourly, weekly, two-week and monthly pay is turned into yearly pay.
- A filing is dropped if its pay works out to more than 20 times the local wage on the same form. Of those 22, 19 are a yearly salary typed as an hourly or weekly rate. My first cutoff was 8 times, and it threw out real surgeons and oncologists.
- A title needs at least 20 filings from at least 3 employers.
- Spelling, capitals and endings like LLC don't split a title or an employer.

What it can't tell you: the pay is what the employer wrote on the form, not what anyone was paid. A filing isn't a visa, and one filing can cover several workers.

## Rebuild the data

Download `LCA_FY2026_Q3.xlsx` and `LCA_FY2026_Q4.xlsx` from the [Labor Department](https://www.dol.gov/agencies/eta/foreign-labor/performance) into a folder called `data`, then:

```
pip install -r tools/requirements.txt
python tools/pay_columns.py data
python tools/build_pay.py data site/pay-data.js
python -m pytest tools
```

All the counting is in [`tools/pay.sql`](tools/pay.sql).

The version before this one was a Next.js app. It's still in the commit history.
