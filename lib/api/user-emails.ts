import { clerkClient } from '@clerk/nextjs/server';

/**
 * Each user's primary email address, keyed by Clerk user ID. Server only and
 * never shown to other users: for sending someone their own notifications.
 * Users without an address, or a failed Clerk lookup, are simply missing
 * from the map.
 */
export async function primaryEmails(userIds: string[]): Promise<Map<string, string>> {
  const emails = new Map<string, string>();
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return emails;

  try {
    const client = await clerkClient();
    // getUserList caps both the id filter and the page at 100.
    for (let i = 0; i < unique.length; i += 100) {
      const batch = unique.slice(i, i + 100);
      const { data: users } = await client.users.getUserList({ userId: batch, limit: batch.length });
      for (const u of users) {
        const email =
          u.emailAddresses?.find((e) => e.id === u.primaryEmailAddressId)?.emailAddress ??
          u.emailAddresses?.[0]?.emailAddress;
        if (email) emails.set(u.id, email);
      }
    }
  } catch (err) {
    console.error('[UserEmails] lookup error:', err instanceof Error ? err.message : err);
  }
  return emails;
}
