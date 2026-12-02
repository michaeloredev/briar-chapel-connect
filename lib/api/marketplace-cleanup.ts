import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/types';
import { removeStorageObjects, storageObjectPath } from '@/lib/api/upload';

type Listing = Pick<Database['public']['Tables']['marketplace_items']['Row'], 'id' | 'user_id' | 'images'>;

/** How long a listing stays up before the daily cleanup removes it. */
export const LISTING_LIFETIME_DAYS = 21;

/** Listings created before this moment have expired. */
export function listingCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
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
