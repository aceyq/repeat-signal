-- Collapses reports into events, then finds the next event of the same kind at the same
-- place. Reports of one kind at one place at the same minute are treated as one event:
-- three people reporting one break-in should not look like three break-ins.

create or replace table events as
with collapsed as (
    select
        city, kind, place,
        occurred_at,
        min(grid_place)                  as grid_place,   -- min(), not any_value(): same answer every run
        min(setting)                     as setting,
        bool_or(coalesce(domestic, false)) as domestic,
        count(*)                         as reports_merged,
        any_value(first_day)             as first_day,
        any_value(last_day)              as last_day
    from place_reports
    where excluded_because is null
    group by city, kind, place, occurred_at
)
select
    *,
    date_diff('day', first_day, occurred_at::date)  as day,
    date_diff('day', occurred_at::date, last_day)   as days_observed_after,
    date_diff('day', occurred_at::date,
        lead(occurred_at::date) over same_place)    as days_to_next,
    date_diff('day',
        lag(occurred_at::date) over same_place, occurred_at::date) as days_since_previous,
    row_number() over same_place                    as sequence_at_place
from collapsed
window same_place as (partition by city, kind, place order by occurred_at);
