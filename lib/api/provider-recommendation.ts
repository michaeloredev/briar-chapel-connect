import { serviceSections } from '@/lib/data/services';

/** How many recommendations one person can have waiting at once. */
export const MAX_PENDING_RECOMMENDATIONS = 3;

const LIMITS = { name: 120, summary: 200, note: 1000, contact: 200 } as const;

export type RecommendationInput = {
  category?: unknown;
  service?: unknown;
  name?: unknown;
  summary?: unknown;
  website?: unknown;
  phone?: unknown;
  email?: unknown;
  note?: unknown;
};

export type Recommendation = {
  /** The composite "<section>/<service>" key providers are stored under. */
  category: string;
  name: string;
  summary: string;
  website: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
};

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** A website as typed ("example.com") made into a full http(s) URL, or null if it isn't one. */
export function normalizeWebsite(value: string): string | null {
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Check a recommendation from the form. Returns the cleaned values, or a
 * message saying what to fix. The service must exist in the catalog, since a
 * provider under an unknown key would be invisible on every page.
 */
export function parseRecommendation(input: RecommendationInput): { ok: true; value: Recommendation } | { ok: false; error: string } {
  const section = text(input.category);
  const service = text(input.service);
  const name = text(input.name);
  const summary = text(input.summary);
  const websiteRaw = text(input.website);
  const phone = text(input.phone);
  const email = text(input.email);
  const note = text(input.note);

  const known = serviceSections.find((s) => s.slug === section)?.items.some((i) => i.slug === service);
  if (!known) return { ok: false, error: 'Choose the kind of service they provide.' };
  if (!name) return { ok: false, error: 'Add the business or person’s name.' };
  if (!summary) return { ok: false, error: 'Add a short line about what they do.' };
  if (name.length > LIMITS.name) return { ok: false, error: `Keep the name under ${LIMITS.name} characters.` };
  if (summary.length > LIMITS.summary) return { ok: false, error: `Keep the summary under ${LIMITS.summary} characters.` };
  if (note.length > LIMITS.note) return { ok: false, error: `Keep the note under ${LIMITS.note} characters.` };
  if ([websiteRaw, phone, email].some((v) => v.length > LIMITS.contact)) {
    return { ok: false, error: 'One of the contact details is too long.' };
  }
  if (!websiteRaw && !phone && !email) {
    return { ok: false, error: 'Add at least one way to reach them: a website, phone number or email.' };
  }

  let website: string | null = null;
  if (websiteRaw) {
    website = normalizeWebsite(websiteRaw);
    if (!website) return { ok: false, error: 'That website doesn’t look right. Try something like example.com.' };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'That email address doesn’t look right.' };
  }

  return {
    ok: true,
    value: {
      category: `${section}/${service}`,
      name,
      summary,
      website,
      phone: phone || null,
      email: email || null,
      note: note || null,
    },
  };
}
