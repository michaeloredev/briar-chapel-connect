-- When the seller was emailed that their listing is about to expire.
-- Listings are removed 21 days after posting (POST /api/cron/expire-listings);
-- the same daily job warns sellers a few days before. Recording the warning,
-- rather than emailing everyone who hits day 18 "today", means a skipped or
-- late run neither misses anyone nor emails them twice.
--
-- Written only by the job through the service role: INSERT and UPDATE on this
-- table stay revoked from anon and authenticated (route_only_content_writes).
ALTER TABLE public.marketplace_items
  ADD COLUMN IF NOT EXISTS expiry_warned_at timestamptz;
