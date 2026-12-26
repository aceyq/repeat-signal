-- Do the busiest places stay busy? Ranks places in Aug 2024 - Mar 2025, then measures
-- the same places over the same eight months a year later. Matching the months keeps
-- season out of it, and using a later period avoids picking winners after the fact.

create or replace table persistence as
with ranked as (
    select
        *,
        row_number() over (partition by city order by events_year1 desc, place) as rank_year1,
        row_number() over (partition by city order by events_year2 desc, place) as rank_year2,
        count(*)     over (partition by city)                                   as places
    from place_totals
),
tiers as (select unnest([0.01, 0.05, 0.10]) as tier)
select
    city, tier,
    count(*)                                                      as places_in_tier,
    sum(events_year1) / any_value(total1)                         as share_year1,
    sum(events_year2) / any_value(total2)                         as share_year2,
    avg((rank_year2 <= ceil(places * tier))::int)                 as still_in_tier
from (
    select *, sum(events_year1) over (partition by city) as total1,
              sum(events_year2) over (partition by city) as total2
    from ranked
), tiers
where rank_year1 <= ceil(places * tier)
group by city, tier
order by city, tier;
