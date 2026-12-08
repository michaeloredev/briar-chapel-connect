-- Provider recommendations: any signed-in member can recommend a provider,
-- which waits as a 'pending' row in services until a superadmin approves it.
--
-- Nothing else needs to change for a pending provider to stay out of sight:
-- the public SELECT policy on services only shows 'active' rows, and every
-- page and count reads through it. Superadmins see pending rows through the
-- service role after the app checks their role. Writes stay route-only (no
-- insert/update/delete policies; see close_privileged_write_rls_gap).
--
-- Approving sets the status to 'active' and clears recommendation_note;
-- rejecting deletes the row.

ALTER TABLE public.services DROP CONSTRAINT services_status_check;
ALTER TABLE public.services
  ADD CONSTRAINT services_status_check
  CHECK (status = ANY (ARRAY['active'::text, 'inactive'::text, 'pending'::text]));

-- Why the neighbor recommends them, for the reviewer only. Cleared on
-- approval, because once a row is active the public SELECT policy exposes
-- every column to anyone with the anon key.
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS recommendation_note text;
