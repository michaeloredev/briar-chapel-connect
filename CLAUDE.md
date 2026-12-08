# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # dev server (Turbopack) on :3000
npm run build    # production build
npm start        # serve the production build
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint (next/core-web-vitals + next/typescript), fails on any warning
npm run test       # Vitest unit tests, once (npm run test:watch to keep running)
npm run check      # all three, in that order
```

`npm run check` plus a build is the full verification path. The same three checks run in GitHub Actions (`.github/workflows/ci.yml`) on pushes to `develop`/`main` and on pull requests, and in a pre-push hook (`.githooks/pre-push`, enabled by the `prepare` script on `npm install`; bypass once with `git push --no-verify`). CI does not build, because a build needs the real env vars.

Tests are `*.test.ts` files next to the module they cover, in the Node environment, and cover pure logic only: date math, image-URL validation, role and group-permission rules, API error mapping. Nothing talks to Supabase, Clerk or R2; mock a module that imports one (see `lib/api/upload.test.ts`). Date assertions are in Briar Chapel time and must pass in any `TZ`. `@next/next/no-img-element` is off on purpose: uploads are already cropped to WebP and served from R2's CDN.

`lib/supabase/types.ts` is hand-written, so keep it in the shape supabase-js expects: a `type` (not an `interface`), `Relationships: []` on every table, and `Views`/`Functions`/`Enums`/`CompositeTypes`. Without that, row types collapse to `never` and code ends up needing `as any` casts.

`next build` writes to `.next`, which is the same directory the dev server serves from — building while `npm run dev` is running will break the live server. Next 15 has no `--distDir` build flag, so to build in isolation use a detached git worktree and hardlink the deps into it (`cp -al ../node_modules node_modules`); a *symlinked* `node_modules` makes Turbopack panic with "points out of the filesystem root".

The provider directory has no seed script: its data is the `provider_catalog` migration, so a database built with `npm run db:push` comes up filled. It inserts a provider only when no row with the same `category` and `title` exists, which makes it a no-op on dev. Catalog logos are fixed R2 objects under `service-images/catalog/`, shared across environments, and `removeStorageObjects()` never deletes that prefix.

## Architecture

Next.js 15 App Router, React 19, Tailwind 4. Auth is **Clerk**; data and file storage are **Supabase**. The two are bridged by Supabase **third-party auth**: the app passes Clerk's ordinary session token (`getToken()`, no JWT template), Supabase verifies it against the Clerk domain registered under Authentication → Third-party auth, and Clerk's Supabase integration (Clerk dashboard → Integrations, enabled per instance) adds the `role: authenticated` claim that makes PostgREST treat the request as signed in. So Postgres RLS policies authorize against the Clerk user ID via `auth.jwt() ->> 'sub'`, and every `user_id` column is a Clerk ID stored as `TEXT`, never a Supabase auth UUID.

### Four Supabase clients — picking the wrong one is the main hazard

| Module | Runs | Auth context |
|---|---|---|
| `lib/supabase/client.ts` | browser | anon key, RLS as signed-out |
| `lib/supabase/server.ts` | server | anon key; pass a Clerk token to act as the user |
| `lib/supabase/auth.ts` → `requireAuthSupabase()` | API routes | **the default for writes** — returns `{ supabase, userId }`, throws `Unauthorized` |
| `lib/supabase/admin.ts` → `createAdminClient()` | server only | service role, **bypasses RLS entirely** |

`requireAuthSupabase()` gives a client whose writes are still checked by RLS, so ownership enforces itself. `createAdminClient()` does not — anything reached through it must be authorized in application code first, normally with `requireRole()`. Routes commonly do both: authenticate with `requireAuthSupabase()`, check the role, then use the admin client for the actual write (see `app/api/providers/route.ts`).

### Roles

`lib/auth/roles.ts` defines a `superadmin > admin > client` hierarchy stored in `user_roles`; a user with no row is `client`. Server-side enforcement is `requireRole(userId, 'admin')`, which throws `Forbidden`. The client mirror is `RoleProvider` (mounted in `app/layout.tsx`, fetches `/api/me/role`) with `<RoleGate minimum="...">` for conditional UI. **`RoleGate` only hides UI** — it is not a security boundary, so every gated action needs the matching `requireRole()` on the server.

**Moderation:** an admin can delete any member's comment, marketplace listing or service review, as well as news posts, events and groups. User content routes share one shape: the author deletes through `requireAuthSupabase()` filtered to their own `user_id`, and only a caller who passes `hasRole(…, 'admin')` is switched to the service-role client (see the `DELETE` in `app/api/service-reviews/route.ts`, pinned by `lib/api/moderation-delete.test.ts`). The owner-only RLS delete policies stay as they are.

### API route conventions

Routes are thin handlers under `app/api/*/route.ts` wrapped in try/catch, returning through `lib/api/response.ts`. `apiError()` maps a thrown `Error('Unauthorized')` → 401 and `Error('Forbidden')` → 403, so route code throws rather than hand-building those responses, and leaks `debug` detail only outside production. `apiBadRequest()` is the 400. Supabase errors are logged as `[Resource][METHOD] …` before being returned.

Because `requireAuthSupabase()` and `requireRole()` signal by throwing, a handler that forgets its try/catch turns an auth failure into a 500.

### Auth routing

`middleware.ts` treats **pages and API routes oppositely**. Pages are public unless listed in `isMembersOnlyPage` (`/news`, `/members`), so a signed-out visitor on a mistyped URL gets `app/not-found.tsx` rather than a sign-in screen; a listed page redirects to `/sign-in` (bare `auth.protect()` would 404 them onto a dead end). API routes are signed-in only unless listed in `isPublicApi`, and return JSON 401, never a redirect. Two GET endpoints are explicitly opened for signed-out reads: `/api/comments` and `/api/me/role`. **A new members-only section must be added to `isMembersOnlyPage` and also check auth on the server itself**, since a forgotten entry would otherwise leave it public. The page redirect carries the requested URL as `redirect_url`, so signing in returns the visitor to it. Protected sections also gate on the server — see `app/members/layout.tsx`.

**News (`/news`) is members-only all the way down:** it is not a public route, the `news_posts` SELECT policy requires a signed-in JWT, and its comments are hidden from signed-out readers by the comments policy. Read it with `newsReader()` (the viewer's own token), never the anon client. Signed out, the home page shows a teaser card instead of posts.

### Services taxonomy

The services catalog is **static data, not database rows**: `lib/data/services.ts` declares sections and items with `slug` and a Lucide icon. Providers stored in the `services` table join to it through a composite `category` string of the form `"<section-slug>/<service-slug>"` (e.g. `home-property-services/cleaning-services`), which is what `/services/[category]/[service]` and the provider data key off. Adding a service category means editing that file *and* using its slugs in any provider rows. Every page under `/services` shares `app/services/layout.tsx`, which is the background and container only, so pages render no wrapper of their own. The section, service and search pages wrap their content in `ServicesShell`: the page title full width on top, then the `ServicesNav` side menu (an accordion of sections, built from that file, with provider counts from `providerCounts()`) beside the content. The overview has no menu, since it is the directory itself.

**Provider recommendations** reuse the `services` table: `POST /api/providers/recommend` lets any signed-in member add a row with status `pending` (at most 3 waiting per person) and emails the admin inbox. RLS shows no one a pending row, so it stays hidden until a superadmin approves it on its service page (`POST /api/providers/review`), which sets it `active` and clears `recommendation_note`; rejecting deletes it. That note is reviewer-only and must be cleared on approval, because the public SELECT policy exposes every column of an active row to the anon key.

### Comments

`comments` is polymorphic over `(entity_type, entity_id)` with `parent_id` for threading, so one table backs discussion on marketplace items, events, groups and news posts. The `components/forum/*` components are correspondingly generic. Its SELECT policy is a `CASE` on `entity_type`: a group's thread follows `can_read_group()`, an event's follows the event's own visibility, and a `news_post` thread is signed-in only, like the post. A new entity type that isn't public needs its own branch there, re-created in a new migration.

### Uploads

Images are stored in **Cloudflare R2**, not Supabase Storage. Every upload route delegates to `handleFileUpload(req, bucket)` in `lib/api/upload.ts`, where `bucket` is a folder in the single R2 bucket: `comment-images`, `marketplace-images`, `group-images`, `general-images` (news post photos; the folder was created before the feature and kept its name) and `service-images` (provider logos). Objects are keyed `<folder>/<userId>/<uuid>.<ext>` and served from `R2_PUBLIC_URL` (`images.briarchapelconnect.com`); see `.env.example` for the `R2_*` vars. It caps files at 2MB and **sniffs magic bytes** to determine type rather than trusting the client's MIME type, accepting only JPEG/PNG/WebP. Client-side cropping/downscaling happens before upload via `lib/images/cropImageToSquareWebp.ts`. Validate a client-supplied image URL with `publicImagePath()` before storing it, so a record can't point at an arbitrary host; for a list of photos on a new post use `ownImageUrls()`, which also requires each to be the caller's own upload. Deleting a parent record should also clean up its stored images; for marketplace listings that is `cleanUpAfterListings()` in `lib/api/marketplace-cleanup.ts`, shared by the seller's delete and the expiry job.

### Scheduled jobs

Listings expire 21 days after posting (`LISTING_LIFETIME_DAYS`), and the seller is emailed 3 days before (`WARNING_DAYS_BEFORE`), recorded in `marketplace_items.expiry_warned_at`. Removal requires both the age and a warning at least 3 days old, so a listing warned late (at launch, or after the job was down) still gets its full notice. `.github/workflows/expire-listings.yml` calls `POST /api/cron/expire-listings` daily; it needs the `SITE_URL` and `CRON_SECRET` repository secrets and skips itself until both exist. `/api/cron/*` is public in `middleware.ts` because no user is signed in, so each route must check `isAuthorizedCron()` (`lib/api/cron.ts`) first; with `CRON_SECRET` unset it refuses everything. Jobs run in the app, not as `pg_cron` SQL, because only the app can delete photos from R2.

### Dates

Events use `lib/utils/date.ts` throughout. Multi-day events are expanded into local day keys by `eventDayKeys()`; calendar and list views must share it, since bucketing with raw UTC ISO strings is what previously made the two disagree across day boundaries.

## Database changes

Schema lives in `supabase/migrations/`, applied with the Supabase CLI — `npm run db:push`. The baseline `20260921002144_remote_schema.sql` was pulled from the live database and builds the whole schema from nothing; every later change is its own timestamped file from `npx supabase migration new <name>`. Never edit an applied migration, and never change the schema through the dashboard SQL editor: that is what silently drifted the old `supabase-schema.sql` away from reality.

Two things `supabase db pull` will not capture, so they have to be written by hand when they change:

- **Storage buckets** are rows in `storage.buckets`, not schema. A pull brings the policies on `storage.objects` and none of the buckets they reference.
- **Revoked privileges.** A dump records the grants that exist, not the ones deliberately taken away.

New tables need RLS enabled and policies written against `auth.jwt() ->> 'sub'` following the existing pattern.

**`user_roles` has RLS enabled and no policies, on purpose.** The anon key is public and Supabase accepts any valid Clerk JWT, so a permissive policy there lets a `client` upsert themselves `superadmin` via PostgREST and bypass every `requireRole()` check. All legitimate access uses the service-role client, which bypasses RLS anyway. Do not add a policy to that table.

More generally, RLS is the real authorization boundary for anything a browser can reach — app-level `requireRole()` only covers traffic that goes through the route. Where the two disagree, the weaker one wins.

## Conventions

- Import via the `@/*` alias rather than relative paths.
- `lib/supabase/types.ts` holds generated `Database` types; derive row shapes from it (`Database['public']['Tables']['services']['Row'|'Insert'|'Update']`) instead of redeclaring them.
- **Where a type lives** follows what it is used by, not what kind of thing it is:
  - used by one module → export it from that module (`GroupCardProps` in `GroupCard.tsx`, `AppRole` in `lib/auth/roles.ts`). This is the default and covers most types.
  - shared by several files in one feature folder → a `types.ts` in that folder (`components/events/types.ts` holds `EventListItem`, used by both the calendar and the day list).
  - shared across unrelated areas → `lib/types/`. Nothing qualifies today, so the folder does not exist; create it only when something genuinely does.

  There is no separate types file for a type with a single consumer.
- Dark mode is supported everywhere via Tailwind `dark:` variants — new UI should carry both.
