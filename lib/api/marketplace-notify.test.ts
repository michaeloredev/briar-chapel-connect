import { describe, expect, it, vi } from 'vitest';

// The module reaches Supabase, Clerk and Resend; none of that runs here.
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }));
vi.mock('@/lib/api/user-emails', () => ({ primaryEmails: vi.fn() }));
vi.mock('@/lib/api/user-names', () => ({ authorNames: vi.fn() }));
vi.mock('@/lib/email/send', () => ({ sendEmail: vi.fn() }));

const { commentNotificationEmail } = await import('@/lib/api/marketplace-notify');

describe('commentNotificationEmail', () => {
  it('names the listing and commenter, quotes the comment and links back', () => {
    const email = commentNotificationEmail({
      listingTitle: 'Oak table',
      commenterName: 'Sam',
      content: 'Is this still available?\nCould pick up Saturday.',
      url: 'https://example.test/marketplace/abc',
    });
    expect(email.subject).toBe('New comment on your listing "Oak table"');
    expect(email.text).toContain('Sam commented on your marketplace listing "Oak table"');
    expect(email.text).toContain('> Is this still available?\n> Could pick up Saturday.');
    expect(email.text).toContain('https://example.test/marketplace/abc');
  });

  it('cuts a long comment short', () => {
    const email = commentNotificationEmail({
      listingTitle: 'Oak table',
      commenterName: 'Sam',
      content: 'x'.repeat(500),
      url: 'https://example.test/marketplace/abc',
    });
    expect(email.text).toContain(`> ${'x'.repeat(300)}…`);
    expect(email.text).not.toContain('x'.repeat(301));
  });
});
