import { describe, expect, it, vi } from 'vitest';

// The module imports the R2 helpers; nothing here should reach storage.
vi.mock('@/lib/api/upload', () => ({
  removeStorageObjects: vi.fn(),
  storageObjectPath: vi.fn(),
}));

const { LISTING_LIFETIME_DAYS, listingCutoff } = await import('@/lib/api/marketplace-cleanup');

describe('listingCutoff', () => {
  it('is exactly the listing lifetime before now', () => {
    const now = new Date('2026-12-22T15:00:00Z');
    expect(LISTING_LIFETIME_DAYS).toBe(21);
    expect(listingCutoff(now).toISOString()).toBe('2026-12-01T15:00:00.000Z');
  });
});
