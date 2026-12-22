import type { Metadata } from 'next';
import Link from 'next/link';
import { SignedIn, SignedOut, SignInButton } from '@clerk/nextjs';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';
import { AddMarketplaceItemButton } from '@/components/marketplace/AddMarketplaceItem';
import { LISTING_LIFETIME_DAYS, listingEndsLabel } from '@/lib/api/marketplace-cleanup';
import MarketplaceItemCard from '@/components/marketplace/MarketplaceItemCard';
import MarketplaceCategoryFilter from '@/components/marketplace/MarketplaceCategoryFilter';
import { isMarketplaceCategory } from '@/lib/data/marketplace-categories';

export const metadata: Metadata = {
  title: 'Marketplace • Briar Chapel Connect',
  description: 'Browse items for sale in Briar Chapel',
};

type SearchParams = Promise<{
  q?: string;
  category?: string;
  condition?: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  min?: string;
  max?: string;
  /** Set by the header's Post menu: open the listing form. */
  new?: string;
}>;

export default async function MarketplacePage({ searchParams }: { searchParams: SearchParams }) {
  const { q = '', category = '', condition = '', min = '', max = '', new: newParam } = await searchParams;

  const supabase = await createClient();
  type Row = Database['public']['Tables']['marketplace_items']['Row'];
  let query = supabase
    .from('marketplace_items')
    .select('*')
    .order('created_at', { ascending: false });

  if (q) {
    // Search title OR description
    const escaped = q.replace(/%/g, '\\%').replace(/_/g, '\\_');
    query = query.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`);
  }
  const categoryFilter = isMarketplaceCategory(category) ? category : '';
  if (categoryFilter) {
    query = query.eq('category', categoryFilter);
  }
  if (condition) {
    query = query.eq('condition', condition);
  }
  const minNum = Number(min);
  const maxNum = Number(max);
  if (Number.isFinite(minNum)) {
    query = query.gte('price', minNum);
  }
  if (Number.isFinite(maxNum) && maxNum > 0) {
    query = query.lte('price', maxNum);
  }

  const { data: items, error } = await query.returns<Row[]>();
  if (error) {
    // Non-fatal: show empty with error text
    console.error('Marketplace query error:', error.message);
  }

  const listings = items ?? [];
  const freeCount = listings.filter((i) => !(Number(i.price) > 0)).length;
  const filtered = Boolean(q || categoryFilter || condition || min || max);
  const summary = q
    ? `${listings.length === 1 ? '1 listing' : `${listings.length} listings`} matching “${q}”`
    : listings.length
      ? `${listings.length === 1 ? '1 listing' : `${listings.length} listings`} from neighbors${
          freeCount && categoryFilter !== 'free' ? `, ${freeCount} of them free` : ''
        }. Each stays up for ${LISTING_LIFETIME_DAYS} days.`
      : `Listings stay up for ${LISTING_LIFETIME_DAYS} days.`;

  return (
    <div className="flex-1 bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div>
            <h1 className="text-6xl font-bold tracking-tight text-slate-900 sm:text-7xl dark:text-white">Buy, sell, give away</h1>
            <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">
              {summary}
              {filtered ? (
                <>
                  {' '}
                  <Link href="/marketplace" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
                    Clear {q ? 'search' : 'filters'}
                  </Link>
                </>
              ) : null}
            </p>
          </div>
          <div>
            <SignedIn>
              <AddMarketplaceItemButton defaultOpen={newParam === '1'} />
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-5 font-semibold text-white hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-200 dark:text-slate-900 dark:hover:bg-brand-100">
                  List an item
                </button>
              </SignInButton>
            </SignedOut>
          </div>
        </header>

        <div className="mb-8">
          <MarketplaceCategoryFilter
            q={q}
            category={categoryFilter}
            condition={condition}
            min={min}
            max={max}
          />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((item) => (
            <Link
              key={item.id}
              href={`/marketplace/${item.id}`}
              className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-slate-900"
            >
              <MarketplaceItemCard
                title={item.title}
                price={item.price}
                condition={item.condition}
                location={item.location}
                createdAt={item.created_at}
                imageUrl={(item.images?.[0] as string | undefined) ?? undefined}
                endsLabel={listingEndsLabel(item.created_at, item.expiry_warned_at)}
              />
            </Link>
          ))}
        </div>

        {!listings.length ? (
          <p className="border-t border-slate-200 pt-6 text-lg text-slate-600 dark:border-slate-700 dark:text-slate-300">
            {filtered
              ? 'Nothing matches those filters. Try another category or clear the search.'
              : 'Nothing listed yet. Be the first to post something.'}
          </p>
        ) : null}
      </div>
    </div>
  );
}
