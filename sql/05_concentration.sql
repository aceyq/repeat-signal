-- How unevenly are events spread over places? Ranks places by volume and accumulates
-- their share of events. Only places with at least one event can be seen, so this
-- understates concentration: quiet blocks aren't in the denominator.

create or replace table place_totals as
select
    city, place,
    count(*)                                               as events,
    count(distinct date_trunc('month', occurred_at))       as active_months,
    count(distinct kind)                                   as kinds,
    count(*) filter (occurred_at::date between date '2024-08-01' and date '2025-03-31') as events_year1,
    count(*) filter (occurred_at::date between date '2025-08-01' and date '2026-03-31') as events_year2
from events
group by city, place;

create or replace table concentration as
with ranked as (
    select
        city, place, events,
        row_number() over busiest                                      as place_rank,
        count(*)     over (partition by city)                          as places,
        sum(events)  over (busiest rows unbounded preceding)           as running_events,
        sum(events)  over (partition by city)                          as all_events
    from place_totals
    window busiest as (partition by city order by events desc, place)
)
select
    city, place_rank, places,
    place_rank / places          as share_of_places,
    running_events / all_events  as share_of_events
from ranked;
