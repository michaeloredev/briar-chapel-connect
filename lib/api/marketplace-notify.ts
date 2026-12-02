import { createAdminClient } from '@/lib/supabase/admin';
import { primaryEmails } from '@/lib/api/user-emails';
import { authorNames } from '@/lib/api/user-names';
import { sendEmail } from '@/lib/email/send';

/** How much of the comment the email quotes before cutting it off. */
const EXCERPT_LENGTH = 300;

/** The email telling a seller someone commented on their listing. */
export function commentNotificationEmail(c: {
  listingTitle: string;
  commenterName: string;
  content: string;
  url: string;
}): { subject: string; text: string } {
  const excerpt =
    c.content.length > EXCERPT_LENGTH ? `${c.content.slice(0, EXCERPT_LENGTH).trimEnd()}…` : c.content;
  return {
    subject: `New comment on your listing "${c.listingTitle}"`,
    text: [
      'Hi neighbor,',
      '',
      `${c.commenterName} commented on your marketplace listing "${c.listingTitle}":`,
      '',
      excerpt
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n'),
      '',
      `Reply on the listing: ${c.url}`,
      '',
      '-- Briar Chapel Connect',
    ].join('\n'),
  };
}

/**
 * Email a listing's seller that someone commented on it, unless the commenter
 * is the seller. Best effort and never throws: called after the comment is
 * saved, and a missing email must never undo or fail the comment.
 */
export async function notifySellerOfComment(c: {
  listingId: string;
  commenterId: string;
  content: string;
  origin: string;
}): Promise<void> {
  try {
    const { data: listing, error } = await createAdminClient()
      .from('marketplace_items')
      .select('id, user_id, title')
      .eq('id', c.listingId)
      .maybeSingle<{ id: string; user_id: string; title: string }>();
    if (error) {
      console.error('[MarketplaceNotify] listing lookup error:', error.message);
      return;
    }
    if (!listing || listing.user_id === c.commenterId) return;

    const [emails, names] = await Promise.all([primaryEmails([listing.user_id]), authorNames([c.commenterId])]);
    const to = emails.get(listing.user_id);
    if (!to) return;

    await sendEmail({
      to,
      ...commentNotificationEmail({
        listingTitle: listing.title,
        commenterName: names.get(c.commenterId) ?? 'A neighbor',
        content: c.content,
        url: `${c.origin}/marketplace/${listing.id}`,
      }),
    });
  } catch (err) {
    console.error('[MarketplaceNotify] send error:', err instanceof Error ? err.message : err);
  }
}
