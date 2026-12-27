-- What employers offered, by job title, in H-1B labor filings.
--
-- Input:  a view called filings, one row per Labor Condition Application (LCA).
-- Output: titles, places, employers and totals, which build_pay.py turns into pay-data.js.
-- Source: U.S. Department of Labor, LCA disclosure data, fiscal year 2026, Q3 and Q4.

create or replace macro per_year(unit) as
  case unit when 'Year' then 1 when 'Month' then 12 when 'Bi-Weekly' then 26 when 'Week' then 52 when 'Hour' then 2080 end;

-- "Google LLC", "GOOGLE LLC" and "Google, L.L.C." should count as one employer.
create or replace macro employer_key(name) as
  trim(regexp_replace(
    regexp_replace(upper(replace(name, '.', '')), '[^A-Z0-9& ]', ' ', 'g'),
    '\s+(LLC|INC|INCORPORATED|CORP|CORPORATION|LTD|LIMITED|LP|LLP|PLC|PC|NA|CO|COMPANY)\b.*$', ''));

create or replace table cleaned as
select
  case_number,
  lower(trim(regexp_replace(job_title, '\s+', ' ', 'g')))          as title,
  trim(regexp_replace(employer_name, '\s+', ' ', 'g'))             as employer,
  employer_key(regexp_replace(employer_name, '\s+', ' ', 'g'))     as employer_id,
  worksite_state                                                   as state,
  worksite_city                                                    as city,
  worksite_county                                                  as county,
  left(worksite_postal_code, 5)                                    as zip,
  try_cast(wage_rate_of_pay_from as double) * per_year(wage_unit_of_pay) as pay,
  try_cast(prevailing_wage as double) * per_year(pw_unit_of_pay)   as local_wage
from filings
where visa_class = 'H-1B'
  and case_status = 'Certified'
  and full_time_position = 'Y';

-- An offer above 20 times the local wage is nearly always a yearly salary typed as an hourly rate.
-- The line can't sit much lower: surgeons and oncologists really are offered 8 to 14 times it.
create or replace table kept as
select * from cleaned
where pay <= 20 * local_wage;

create or replace table titles as
select
  title,
  count(*)                              as filings,
  count(distinct employer_id)           as employers,
  round(quantile_cont(pay, 0.10))::int  as p10,
  round(quantile_cont(pay, 0.25))::int  as p25,
  round(quantile_cont(pay, 0.50))::int  as p50,
  round(quantile_cont(pay, 0.75))::int  as p75,
  round(quantile_cont(pay, 0.90))::int  as p90
from kept
group by title
having count(*) >= 20 and count(distinct employer_id) >= 3;

-- 100 dots per title: the 0.5th, 1.5th ... 99.5th percentile, rounded down to $5,000 steps.
create or replace table dots as
select title, unnest(quantile_cont(pay, [ (i + 0.5) / 100 for i in range(100) ])) as pay
from kept
where title in (select title from titles)
group by title;

create or replace table places as
select title, state, count(*) as filings, round(median(pay))::int as p50
from kept
where title in (select title from titles) and state is not null
group by title, state
having count(*) >= 5
qualify row_number() over (partition by title order by count(*) desc, state) <= 6;

create or replace table top_employers as
select title, mode(employer) as employer, count(*) as filings, round(median(pay))::int as p50
from kept
where title in (select title from titles)
group by title, employer_id
qualify row_number() over (partition by title order by count(*) desc, employer_id) <= 6;

create or replace table totals as
select
  (select count(*) from filings where visa_class = 'H-1B') as h1b_filings,
  (select count(*) from cleaned)                           as certified_full_time,
  (select count(*) from kept)                              as kept,
  (select count(*) from titles)                            as titles,
  (select sum(filings) from titles)                        as filings_in_titles,
  (select round(median(pay))::int from kept)               as p50_all;
