import { describe, expect, it } from 'vitest';
import { normalizeWebsite, parseRecommendation } from '@/lib/api/provider-recommendation';

const valid = {
  category: 'home-property-services',
  service: 'cleaning-services',
  name: 'Sparkle Cleaning',
  summary: 'House and move-out cleaning',
  phone: '(919) 555-0100',
};

describe('parseRecommendation', () => {
  it('accepts a complete recommendation and builds the category key', () => {
    const result = parseRecommendation({ ...valid, note: '  Did our whole house.  ' });
    expect(result).toEqual({
      ok: true,
      value: {
        category: 'home-property-services/cleaning-services',
        name: 'Sparkle Cleaning',
        summary: 'House and move-out cleaning',
        website: null,
        phone: '(919) 555-0100',
        email: null,
        note: 'Did our whole house.',
      },
    });
  });

  it('rejects a service that is not in the catalog', () => {
    expect(parseRecommendation({ ...valid, service: 'made-up' }).ok).toBe(false);
  });

  it('needs a name, a summary and at least one contact', () => {
    expect(parseRecommendation({ ...valid, name: ' ' }).ok).toBe(false);
    expect(parseRecommendation({ ...valid, summary: '' }).ok).toBe(false);
    expect(parseRecommendation({ ...valid, phone: '' }).ok).toBe(false);
  });

  it('checks the website and email', () => {
    const site = parseRecommendation({ ...valid, website: 'sparkle.example' });
    expect(site.ok && site.value.website).toBe('https://sparkle.example/');
    expect(parseRecommendation({ ...valid, website: 'not a site' }).ok).toBe(false);
    expect(parseRecommendation({ ...valid, email: 'nope' }).ok).toBe(false);
  });
});

describe('normalizeWebsite', () => {
  it('adds https:// and refuses other schemes', () => {
    expect(normalizeWebsite('example.com')).toBe('https://example.com/');
    expect(normalizeWebsite('http://example.com/a')).toBe('http://example.com/a');
    expect(normalizeWebsite('javascript:alert(1)')).toBeNull();
    expect(normalizeWebsite('localhost')).toBeNull();
  });
});
