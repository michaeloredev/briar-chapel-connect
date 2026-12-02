import { timingSafeEqual } from 'node:crypto';

/**
 * Whether a request carries the scheduler's secret as
 * `Authorization: Bearer <CRON_SECRET>`. With no secret configured nothing is
 * accepted, so an unset env var can never leave a job open to anyone.
 * Compared in constant time so the secret can't be guessed byte by byte.
 */
export function isAuthorizedCron(authorization: string | null, secret: string | undefined): boolean {
  const expected = secret?.trim();
  if (!expected || !authorization) return false;
  const given = Buffer.from(authorization);
  const wanted = Buffer.from(`Bearer ${expected}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}
