-- Repeat rate by month of the first event, one column per follow-up window. A cell is
-- null when any day of that month had less follow-up than the window needs, so an
-- unfinished month can't be mistaken for a quiet one.
--
-- "Repeat" means another event of the same kind at the same place on a LATER day, within
-- the window. Several reports on one day don't count as a repeat.

create or replace table next_day as
with days as (
    select distinct city, kind, place, day from events
)
select *, lead(day) over (partition by city, kind, place order by day) - day as days_to_next_day
from days;

create or replace table repeat_by_month as
select
    e.city, e.kind,
    date_trunc('month', e.occurred_at)::date as month,
    count(*)                                 as events,
    case when min(days_observed_after) >= 7  then avg(coalesce(days_to_next_day <= 7,  false)::int) end as within_7,
    case when min(days_observed_after) >= 30 then avg(coalesce(days_to_next_day <= 30, false)::int) end as within_30,
    case when min(days_observed_after) >= 90 then avg(coalesce(days_to_next_day <= 90, false)::int) end as within_90
from events e
join next_day using (city, kind, place, day)
group by all
order by city, kind, month;
