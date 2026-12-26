-- One row per police report.
--
-- The three sources don't share a grain. Chicago and New York publish one row per
-- report. San Francisco publishes one row per offense code, so a single report with
-- three codes appears three times. Its row_id is the report id (7 digits) followed by
-- the offense code (5 digits).

create or replace table reports as
with chicago as (
    select
        'chicago'                                   as city,
        id                                          as report_id,
        date::timestamp                             as occurred_at,
        -- From August 2024 Chicago files car break-ins under BURGLARY (2 that July, over
        -- 1,000 a month by May 2026). New York and San Francisco call them theft. Left
        -- alone, a filing change looks like a wave of home break-ins.
        case when primary_type = 'BURGLARY' and description = 'BURGLARY FROM MOTOR VEHICLE'
             then 'BURGLARY FROM MOTOR VEHICLE' else primary_type end as raw_category,
        location_description                        as setting,
        block                                       as raw_place,
        latitude::double                            as lat,
        longitude::double                           as lon,
        coalesce(domestic, false)                   as domestic,
        row_number() over (partition by id order by date) as copy_number
    from raw_chicago
),
nyc as (
    select
        'nyc', cmplnt_num,
        cmplnt_fr_dt::date + cmplnt_fr_tm::time,
        nullif(ofns_desc, '(null)'),
        prem_typ_desc,
        null,
        nullif(latitude::double, 0), nullif(longitude::double, 0),
        null,
        row_number() over (partition by cmplnt_num order by cmplnt_fr_dt)
    from raw_nyc
),
sf_ranked as (
    -- Keep the code that names one of the six kinds studied here, if the report has one,
    -- so a burglary filed with a warrant code is still a burglary.
    select
        left(s.row_id, 7) as report_id, s.*, k.kind,
        row_number() over (
            partition by left(s.row_id, 7)
            order by (k.kind is null), k.priority, s.row_id
        ) as copy_number
    from raw_sf s
    left join kinds k on k.city = 'sf' and k.raw_category = s.incident_category
),
sf as (
    select
        'sf', report_id, incident_datetime::timestamp, incident_category,
        incident_subcategory, null, latitude::double, longitude::double, null, copy_number
    from sf_ranked
)
select * from chicago
union all select * from nyc
union all select * from sf;
