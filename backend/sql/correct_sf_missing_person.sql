-- Moves San Francisco's missing-person reports out of "kidnapping".
--
-- An early version of the category mapping sent San Francisco's "Missing Person" label to
-- "kidnapping". No other San Francisco label maps there, so every one of these rows is a
-- missing-person report. The mapping and data/processed/monthly_aggregates.parquet are
-- fixed. This applies the same change to a database that was seeded before the fix.
--
-- It runs as one step. If any check fails, nothing changes. Running it twice is harmless.
-- It touches only San Francisco's "kidnapping" and "other_administrative" rows.

do $$
declare
    before_total   bigint;
    before_moving  bigint;
    before_other   bigint;
begin
    select sum(incident_count) into before_total from monthly_aggregates;
    select coalesce(sum(incident_count), 0) into before_moving
        from monthly_aggregates where city = 'sf' and category = 'kidnapping';
    select sum(incident_count) into before_other
        from monthly_aggregates where city = 'sf' and category = 'other_administrative';

    if before_moving = 0 then
        raise notice 'Already corrected. Nothing changed.';
        return;
    end if;
    if before_moving <> 4794 or before_total <> 1652117 then
        raise exception 'Expected 4,794 of 1,652,117 but found % of %. Nothing changed.', before_moving, before_total;
    end if;

    -- 1. Where the month and neighborhood already have an "other_administrative" row, add to it.
    update monthly_aggregates as other
    set incident_count = other.incident_count + missing.incident_count
    from monthly_aggregates as missing
    where missing.city = 'sf' and missing.category = 'kidnapping'
      and other.city = 'sf' and other.category = 'other_administrative'
      and other.year_month = missing.year_month
      and other.neighborhood_id is not distinct from missing.neighborhood_id;

    -- 2. Remove the rows just added in, so they aren't counted twice.
    delete from monthly_aggregates as missing
    using monthly_aggregates as other
    where missing.city = 'sf' and missing.category = 'kidnapping'
      and other.city = 'sf' and other.category = 'other_administrative'
      and other.year_month = missing.year_month
      and other.neighborhood_id is not distinct from missing.neighborhood_id;

    -- 3. Relabel any that had no row to join.
    update monthly_aggregates set category = 'other_administrative'
    where city = 'sf' and category = 'kidnapping';

    if (select sum(incident_count) from monthly_aggregates) <> before_total
       or (select sum(incident_count) from monthly_aggregates
           where city = 'sf' and category = 'other_administrative') <> before_other + before_moving then
        raise exception 'Totals do not match. Nothing changed.';
    end if;
    raise notice 'Moved % reports.', before_moving;
end $$;

-- Should read: kidnapping 0, other_administrative 57994, all_reports 1652117, all_rows 97975
select
    coalesce(sum(incident_count) filter (where city = 'sf' and category = 'kidnapping'), 0) as kidnapping,
    sum(incident_count) filter (where city = 'sf' and category = 'other_administrative') as other_administrative,
    sum(incident_count) as all_reports,
    count(*) as all_rows
from monthly_aggregates;
