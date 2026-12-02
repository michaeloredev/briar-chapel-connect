import { NextResponse } from 'next/server';
import type { Database } from '@/lib/supabase/types';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError } from '@/lib/api/response';
import { isAuthorizedCron } from '@/lib/api/cron';
import {
  cleanUpAfterListings,
  expiryWarningEmail,
  listingCutoff,
  noticeCutoff,
  warningCutoff,
  LISTING_LIFETIME_DAYS,
} from '@/lib/api/marketplace-cleanup';
import { primaryEmails } from '@/lib/api/user-emails';
import { sendEmail } from '@/lib/email/send';

type Row = Database['public']['Tables']['marketplace_items']['Row'];
type Listing = Pick<Row, 'id' | 'user_id' | 'images'>;
type DueListing = Pick<Row, 'id' | 'user_id' | 'title' | 'created_at'>;

/** Resend's default limit is 2 requests a second; stay under it. */
const SEND_GAP_MS = 600;
/** Warnings sent per run; any beyond this go out the next day. */
const MAX_WARNINGS_PER_RUN = 100;

type Admin = ReturnType<typeof createAdminClient>;

/**
 * Email each seller whose listing has reached its warning day and hasn't been
 * warned, then record the warning. A failed send is left unrecorded so the
 * next run retries it; a seller with no email address is recorded anyway,
 * since retrying can't help. Never throws: a warning problem must not fail
 * the expiry that already happened.
 */
async function sendExpiryWarnings(admin: Admin, origin: string): Promise<{ warned: number; failed: number }> {
  const { data, error } = await admin
    .from('marketplace_items')
    .select('id, user_id, title, created_at')
    .lt('created_at', warningCutoff().toISOString())
    .is('expiry_warned_at', null)
    .order('created_at', { ascending: true })
    .limit(MAX_WARNINGS_PER_RUN)
    .returns<DueListing[]>();
  if (error) {
    console.error('[Cron][expire-listings] warning fetch error:', error.message);
    return { warned: 0, failed: 0 };
  }

  const due = data ?? [];
  const emails = await primaryEmails(due.map((l) => l.user_id));
  const done: string[] = [];
  let warned = 0;
  let failed = 0;

  for (const listing of due) {
    const to = emails.get(listing.user_id);
    if (!to) {
      done.push(listing.id);
      continue;
    }
    try {
      if (warned + failed > 0) await new Promise((r) => setTimeout(r, SEND_GAP_MS));
      await sendEmail({
        to,
        ...expiryWarningEmail({
          title: listing.title,
          createdAt: listing.created_at,
          url: `${origin}/marketplace/${listing.id}`,
          warnedAt: new Date(),
        }),
      });
      done.push(listing.id);
      warned += 1;
    } catch (err) {
      failed += 1;
      console.error('[Cron][expire-listings] warning send error:', listing.id, err instanceof Error ? err.message : err);
    }
  }

  if (done.length > 0) {
    const { error: markError } = await admin
      .from('marketplace_items')
      .update({ expiry_warned_at: new Date().toISOString() })
      .in('id', done);
    if (markError) console.error('[Cron][expire-listings] warning mark error:', markError.message);
  }
  return { warned, failed };
}

/**
 * POST /api/cron/expire-listings — delete marketplace listings older than
 * LISTING_LIFETIME_DAYS, with their comments and photos, then email the
 * sellers of listings that expire in WARNING_DAYS_BEFORE days.
 *
 * Called once a day by .github/workflows/expire-listings.yml. Not a user
 * route: middleware lets it through signed out, and it answers only to
 * `Authorization: Bearer <CRON_SECRET>`.
 */
export async function POST(req: Request) {
  if (!isAuthorizedCron(req.headers.get('authorization'), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const cutoff = listingCutoff().toISOString();
    const admin = createAdminClient();

    // Old enough AND warned long enough ago: every seller gets their full
    // notice, even one warned late. Deleted and returned in one statement, so
    // the photo cleanup covers exactly what was deleted.
    const { data, error } = await admin
      .from('marketplace_items')
      .delete()
      .lt('created_at', cutoff)
      .lt('expiry_warned_at', noticeCutoff().toISOString())
      .select('id, user_id, images')
      .returns<Listing[]>();

    if (error) {
      console.error('[Cron][expire-listings] delete error:', error.message);
      return apiError(error, 'Failed to expire listings');
    }

    const expired = data ?? [];
    await cleanUpAfterListings(admin, expired);

    // After the delete, so nothing removed in this run is warned about.
    const { warned, failed } = await sendExpiryWarnings(admin, new URL(req.url).origin);

    console.log(
      `[Cron][expire-listings] removed ${expired.length} listing(s) older than ${LISTING_LIFETIME_DAYS} days; ` +
        `warned ${warned} seller(s), ${failed} warning(s) failed`,
    );
    return NextResponse.json({ removed: expired.length, warned, warningsFailed: failed, cutoff });
  } catch (err) {
    return apiError(err, 'Failed to expire listings');
  }
}
