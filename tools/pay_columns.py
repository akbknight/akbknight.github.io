"""Keep the columns that pay.sql and map.sql need from the Labor Department's two Excel files.

Usage: python pay_columns.py <folder with LCA_FY2026_Q3.xlsx and LCA_FY2026_Q4.xlsx>

The files come from https://www.dol.gov/agencies/eta/foreign-labor/performance
"""
import sys

import polars as pl

COLUMNS = ["CASE_NUMBER", "CASE_STATUS", "VISA_CLASS", "JOB_TITLE", "FULL_TIME_POSITION", "EMPLOYER_NAME",
           "WORKSITE_STATE", "WAGE_RATE_OF_PAY_FROM", "WAGE_UNIT_OF_PAY", "PREVAILING_WAGE", "PW_UNIT_OF_PAY",
           "WORKSITE_CITY", "WORKSITE_COUNTY", "WORKSITE_POSTAL_CODE"]

folder = sys.argv[1]
for quarter in ("Q3", "Q4"):
    table = pl.read_excel(f"{folder}/LCA_FY2026_{quarter}.xlsx", engine="calamine", infer_schema_length=0, columns=COLUMNS)
    table.select(COLUMNS).write_parquet(f"{folder}/pay_{quarter.lower()}.parquet")
    print(quarter, table.height, "rows")
