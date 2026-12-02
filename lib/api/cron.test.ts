import { describe, expect, it } from 'vitest';
import { isAuthorizedCron } from '@/lib/api/cron';

describe('isAuthorizedCron', () => {
  it('accepts the configured secret as a bearer token', () => {
    expect(isAuthorizedCron('Bearer s3cret', 's3cret')).toBe(true);
  });

  it('rejects a wrong or missing token', () => {
    expect(isAuthorizedCron('Bearer nope', 's3cret')).toBe(false);
    expect(isAuthorizedCron('s3cret', 's3cret')).toBe(false);
    expect(isAuthorizedCron(null, 's3cret')).toBe(false);
  });

  it('rejects everything when no secret is configured', () => {
    expect(isAuthorizedCron('Bearer ', undefined)).toBe(false);
    expect(isAuthorizedCron('Bearer ', '   ')).toBe(false);
    expect(isAuthorizedCron('Bearer undefined', undefined)).toBe(false);
  });
});
