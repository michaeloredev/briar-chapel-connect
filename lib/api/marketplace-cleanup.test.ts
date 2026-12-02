import { describe, expect, it, vi } from 'vitest';

// The module imports the R2 helpers; nothing here should reach storage.
vi.mock('@/lib/api/upload', () => ({
  removeStorageObjects: vi.fn(),
  storageObjectPath: vi.fn(),
}));

const { LISTING_LIFETIME_DAYS, WARNING_DAYS_BEFORE, listingCutoff, warningCutoff, expiryWarningEmail, listingExpiresAt } =
  await import('@/lib/api/marketplace-cleanup');

describe('listingCutoff', () => {
  it('is exactly the listing lifetime before now', () => {
    const now = new Date('2026-12-22T15:00:00Z');
    expect(LISTING_LIFETIME_DAYS).toBe(21);
    expect(listingCutoff(now).toISOString()).toBe('2026-12-01T15:00:00.000Z');
  });
});

describe('warningCutoff', () => {
  it('is the warning lead time before the listing cutoff', () => {
    const now = new Date('2026-12-22T15:00:00Z');
    expect(WARNING_DAYS_BEFORE).toBe(3);
    expect(warningCutoff(now).toISOString()).toBe('2026-12-04T15:00:00.000Z');
  });
});

describe('expiryWarningEmail', () => {
  it('names the listing and its removal day in Briar Chapel time', () => {
    // Posted 11pm Eastern on Nov 13 (04:00Z Nov 14): expires Dec 4 Eastern,
    // even though 21 days later is already Dec 5 in UTC.
    const email = expiryWarningEmail({
      title: 'Oak table',
      createdAt: '2026-11-14T04:00:00Z',
      url: 'https://example.test/marketplace/abc',
      warnedAt: new Date('2026-12-01T09:00:00Z'),
    });
    expect(email.subject).toBe('Your listing "Oak table" expires on Friday, December 4');
    expect(email.text).toContain('https://example.test/marketplace/abc');
    expect(email.text).toContain('21 days');
  });
});

describe('listingExpiresAt', () => {
  it('is 21 days after posting when the warning came on time', () => {
    expect(listingExpiresAt('2026-11-01T12:00:00Z', new Date('2026-11-19T12:00:00Z')).toISOString()).toBe(
      '2026-11-22T12:00:00.000Z',
    );
  });

  it('waits for the full notice when the warning came late', () => {
    // Posted long ago, warned today: three days from now, not in the past.
    expect(listingExpiresAt('2026-08-01T12:00:00Z', new Date('2026-12-01T09:00:00Z')).toISOString()).toBe(
      '2026-12-04T09:00:00.000Z',
    );
  });
});
