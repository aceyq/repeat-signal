-- Decides, for every source row, whether it can be used to study repetition at a place,
-- and records the first reason it can't. Nothing is dropped silently: the ledger in
-- 03_ledger.sql adds back up to the source files.
--
-- A "place" is the finest location each city publishes, and all three are blurred on
-- purpose:  Chicago = a hundred-block ("001XX N STATE ST"); New York = a point snapped to
-- a street segment or intersection, rounded here to about 10 m because the same spot
-- appears with slightly different coordinates; San Francisco = the nearest intersection.

create or replace table place_reports as
with joined as (
    select
        r.*,
        k.kind,
        case r.city
            when 'chicago' then r.raw_place
            else printf('%.4f,%.4f', r.lat, r.lon)
        end as place,
        printf('%.3f,%.3f', r.lat, r.lon) as grid_place,       -- about 100 m, robustness only
        w.first_day, w.last_day
    from reports r
    join windows w using (city)
    left join kinds k on k.city = r.city and k.raw_category = r.raw_category
)
select
    *,
    case
        when copy_number > 1                          then '1 extra offense code or duplicate row'
        when occurred_at is null                      then '2 no usable date'
        when occurred_at::date < first_day
          or occurred_at::date > last_day             then '3 outside the complete date range'
        when kind is null                             then '4 not one of the six kinds studied'
        when place is null
          or (city <> 'chicago' and lat is null)      then '5 no usable location'
    end as excluded_because
from joined;
