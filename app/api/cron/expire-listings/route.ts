import { NextResponse } from 'next/server';
import type { Database } from '@/lib/supabase/types';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError } from '@/lib/api/response';
import { isAuthorizedCron } from '@/lib/api/cron';
import { cleanUpAfterListings, listingCutoff, LISTING_LIFETIME_DAYS } from '@/lib/api/marketplace-cleanup';

type Listing = Pick<Database['public']['Tables']['marketplace_items']['Row'], 'id' | 'user_id' | 'images'>;

/**
 * POST /api/cron/expire-listings — delete marketplace listings older than
 * LISTING_LIFETIME_DAYS, with their comments and photos.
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

    // Delete and get the removed rows back in one statement, so the photo
    // cleanup covers exactly what was deleted.
    const { data, error } = await admin
      .from('marketplace_items')
      .delete()
      .lt('created_at', cutoff)
      .select('id, user_id, images')
      .returns<Listing[]>();

    if (error) {
      console.error('[Cron][expire-listings] delete error:', error.message);
      return apiError(error, 'Failed to expire listings');
    }

    const expired = data ?? [];
    await cleanUpAfterListings(admin, expired);

    console.log(`[Cron][expire-listings] removed ${expired.length} listing(s) older than ${LISTING_LIFETIME_DAYS} days`);
    return NextResponse.json({ removed: expired.length, cutoff });
  } catch (err) {
    return apiError(err, 'Failed to expire listings');
  }
}
