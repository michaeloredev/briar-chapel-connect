import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppRole } from '@/lib/auth/roles';

// The DELETE handlers for listings and reviews let an admin remove anyone's
// row through the service-role client, which bypasses RLS. These tests pin
// down that only an admin ever reaches that client, and that everyone else
// stays on their own RLS-checked client, filtered to their own rows.

type Call = { client: 'user' | 'admin'; table: string; op: string; filters: [string, unknown][] };
let calls: Call[];
let role: AppRole;
let rowExists: boolean;

/** A stand-in for a supabase-js query: records the chain, resolves like PostgREST. */
function fakeClient(client: Call['client']) {
  return {
    from(table: string) {
      const call: Call = { client, table, op: 'select', filters: [] };
      calls.push(call);
      const row = { id: 'row-1', user_id: 'owner', images: [] };
      // A row-level filter on someone else's user_id matches nothing, as RLS would.
      const matches = () =>
        rowExists && call.filters.every(([col, v]) => col !== 'user_id' || v === 'owner');
      const builder = {
        select: () => builder,
        delete: () => ((call.op = 'delete'), builder),
        eq: (col: string, v: unknown) => (call.filters.push([col, v]), builder),
        maybeSingle: async () => ({ data: matches() ? row : null, error: null }),
        then: (resolve: (r: unknown) => void) =>
          resolve({ data: matches() ? [{ id: row.id }] : [], error: null }),
      };
      return builder;
    },
  };
}

const userClient = fakeClient('user');
const adminClient = fakeClient('admin');

vi.mock('@/lib/supabase/auth', () => ({
  requireAuthSupabase: vi.fn(async () => ({ supabase: userClient, userId: currentUser })),
}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => adminClient }));
vi.mock('@/lib/auth/roles', async () => {
  const levels: Record<AppRole, number> = { superadmin: 3, admin: 2, client: 1 };
  return {
    getUserRole: async () => role,
    hasRole: (r: AppRole, need: AppRole) => levels[r] >= levels[need],
  };
});
vi.mock('@/lib/api/user-names', () => ({ authorNames: vi.fn() }));
vi.mock('@/lib/api/marketplace-cleanup', () => ({ cleanUpAfterListings: vi.fn() }));
vi.mock('@/lib/api/upload', () => ({ ownImageUrls: vi.fn() }));

let currentUser = 'someone-else';

const reviews = await import('@/app/api/service-reviews/route');
const listings = await import('@/app/api/marketplace-items/route');

const del = (path: string) => new Request(`http://localhost${path}?id=row-1`, { method: 'DELETE' });

beforeEach(() => {
  calls = [];
  role = 'client';
  rowExists = true;
  currentUser = 'someone-else';
});

describe.each([
  ['service review', () => reviews.DELETE(del('/api/service-reviews'))],
  ['marketplace listing', () => listings.DELETE(del('/api/marketplace-items'))],
])('DELETE %s', (_name, run) => {
  it("lets an admin delete someone else's row through the service-role client", async () => {
    role = 'admin';
    const res = await run();
    expect(res.status).toBe(204);
    const deletes = calls.filter((c) => c.op === 'delete');
    expect(deletes).toHaveLength(1);
    expect(deletes[0].client).toBe('admin');
  });

  it("refuses a member deleting someone else's row, without touching the service role", async () => {
    const res = await run();
    expect(res.status).toBe(404);
    expect(calls.every((c) => c.client === 'user')).toBe(true);
    expect(calls.every((c) => c.filters.some(([col, v]) => col === 'user_id' && v === currentUser))).toBe(
      true,
    );
  });

  it('lets the author delete their own row through their own client', async () => {
    currentUser = 'owner';
    const res = await run();
    expect(res.status).toBe(204);
    expect(calls.filter((c) => c.op === 'delete').map((c) => c.client)).toEqual(['user']);
  });

  it('reports a missing row to an admin as not found', async () => {
    role = 'admin';
    rowExists = false;
    expect((await run()).status).toBe(404);
  });
});
