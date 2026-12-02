import { sendEmail } from '@/lib/email/send';

/** Where support tickets and group proposals go. */
export const ADMIN_INBOX = 'michael.ore.dev@gmail.com';

/**
 * Email the admin inbox. Throws when RESEND_API_KEY is missing or Resend
 * refuses, so a caller that must not fail on email has to catch.
 */
export async function sendAdminEmail(message: { subject: string; text: string; replyTo?: string }): Promise<void> {
  await sendEmail({ to: ADMIN_INBOX, ...message });
}
