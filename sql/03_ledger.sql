-- Where every source row went. Checked against the raw row counts in analysis/quality.py.
create or replace table ledger as
select city, coalesce(excluded_because, '0 kept') as outcome, count(*) as n
from place_reports
group by all;
