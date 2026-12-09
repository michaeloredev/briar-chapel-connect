import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { removeStorageObjects, storageObjectPath } from '@/lib/api/upload';
import { SITE_TIME_ZONE } from '@/lib/utils/date';

type Listing = Pick<Database['public']['Tables']['marketplace_items']['Row'], 'id' | 'user_id' | 'images'>;

/**
 * How long a listing stays up before the daily cleanup removes it. Removal
 * also waits until the seller has had WARNING_DAYS_BEFORE days' notice, so a
 * listing that was warned late (at launch, or after the job was down) gets
 * its full notice rather than vanishing.
 */
export const LISTING_LIFETIME_DAYS = 21;

/** How many days' warning a seller gets before their listing is removed. */
export const WARNING_DAYS_BEFORE = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Listings created before this moment have expired. */
export function listingCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - LISTING_LIFETIME_DAYS * DAY_MS);
}

/** Listings warned before this moment have had their full notice. */
export function noticeCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - WARNING_DAYS_BEFORE * DAY_MS);
}

/** Listings created before this moment are due their expiry warning. */
export function warningCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - (LISTING_LIFETIME_DAYS - WARNING_DAYS_BEFORE) * DAY_MS);
}

/**
 * When a listing posted at `createdAt` and warned at `warnedAt` expires:
 * LISTING_LIFETIME_DAYS after posting, or WARNING_DAYS_BEFORE after the
 * warning, whichever is later.
 */
export function listingExpiresAt(createdAt: string, warnedAt: Date = new Date()): Date {
  const byAge = new Date(createdAt).getTime() + LISTING_LIFETIME_DAYS * DAY_MS;
  const byNotice = warnedAt.getTime() + WARNING_DAYS_BEFORE * DAY_MS;
  return new Date(Math.max(byAge, byNotice));
}

/**
 * "Ends today", "Ends tomorrow" or "Ends in N days" for a listing in its last
 * WARNING_DAYS_BEFORE days, so buyers see it is about to go; null before that.
 * Counts from the same expiry the job uses, treating a listing not yet warned
 * as if warned now, which is when the next run would warn it.
 */
export function listingEndsLabel(
  createdAt: string,
  warnedAt: string | null,
  now: Date = new Date(),
): string | null {
  const expires = listingExpiresAt(createdAt, warnedAt ? new Date(warnedAt) : now);
  const daysLeft = Math.ceil((expires.getTime() - now.getTime()) / DAY_MS);
  if (daysLeft > WARNING_DAYS_BEFORE) return null;
  if (daysLeft <= 0) return 'Ends today';
  if (daysLeft === 1) return 'Ends tomorrow';
  return `Ends in ${daysLeft} days`;
}

/**
 * The warning email for one listing. It gives the day the listing expires, in
 * Briar Chapel time; the removal itself happens at the next daily run after
 * that, so the email says "expires" rather than promising an exact moment.
 */
export function expiryWarningEmail(listing: { title: string; createdAt: string; url: string; warnedAt?: Date }): {
  subject: string;
  text: string;
} {
  const expiresOn = listingExpiresAt(listing.createdAt, listing.warnedAt).toLocaleDateString('en-US', {
    timeZone: SITE_TIME_ZONE,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  return {
    subject: `Your listing "${listing.title}" expires on ${expiresOn}`,
    text: [
      'Hi neighbor,',
      '',
      `Marketplace listings come down ${LISTING_LIFETIME_DAYS} days after they're posted, so your listing "${listing.title}" expires on ${expiresOn}. It will be removed then, along with its photos and comments.`,
      '',
      `View it here: ${listing.url}`,
      '',
      "If it's sold, you're all set and don't need to do anything. If it's still available, you're welcome to post it again after it's removed.",
      '',
      '-- Briar Chapel Connect',
    ].join('\n'),
  };
}

/**
 * Everything that has to go once listings are deleted: their comment threads
 * and every photo in R2, the listing's own and its comments'. Comments are
 * polymorphic (no foreign key), so nothing cascades on its own.
 *
 * Call it after the listing rows are deleted, with the service-role client.
 * Shared by the seller's own delete and the expiry job so they can't drift
 * apart. Failures are logged, not thrown: the listings are already gone, and
 * a leftover photo is better than reporting the delete as failed.
 */
export async function cleanUpAfterListings(
  admin: SupabaseClient<Database>,
  listings: Listing[],
): Promise<void> {
  if (listings.length === 0) return;
  const ids = listings.map((l) => l.id);

  // A listing's photos must be its owner's own uploads; anything else in the
  // array is left alone rather than deleting someone else's file.
  const listingImagePaths = listings.flatMap((l) =>
    (l.images ?? [])
      .map((ref) => storageObjectPath(String(ref), 'marketplace-images'))
      .filter((path): path is string => Boolean(path && path.startsWith(`${l.user_id}/`))),
  );

  let commentImagePaths: string[] = [];
  const { data: comments, error: fetchError } = await admin
    .from('comments')
    .select('images')
    .eq('entity_type', 'marketplace_item')
    .in('entity_id', ids)
    .returns<Pick<Database['public']['Tables']['comments']['Row'], 'images'>[]>();
  if (fetchError) {
    console.error('[MarketplaceCleanup] comments fetch error:', fetchError.message);
  } else {
    commentImagePaths = (comments ?? []).flatMap((c) =>
      (c.images ?? [])
        .map((ref) => storageObjectPath(String(ref), 'comment-images'))
        .filter((path): path is string => Boolean(path)),
    );
  }

  const { error: deleteError } = await admin
    .from('comments')
    .delete()
    .eq('entity_type', 'marketplace_item')
    .in('entity_id', ids);
  if (deleteError) {
    console.error('[MarketplaceCleanup] comments delete error:', deleteError.message);
  }

  await removeStorageObjects('marketplace-images', listingImagePaths);
  await removeStorageObjects('comment-images', commentImagePaths);
}
