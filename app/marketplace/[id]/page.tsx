import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';
import MarketplaceImageCarousel from '@/components/marketplace/MarketplaceImageCarousel';
import { auth } from '@clerk/nextjs/server';
import { getUserRole, hasRole } from '@/lib/auth/roles';
import DeleteMarketplaceItemButton from '@/components/marketplace/DeleteMarketplaceItemButton';
import CommentThread from '@/components/forum/CommentThread';
import SetBreadcrumbTitle from '@/components/common/SetBreadcrumbTitle';
import { ImageIcon } from 'lucide-react';
import { listingEndsLabel } from '@/lib/api/marketplace-cleanup';
import { formatPostTime } from '@/lib/utils/date';
import { MARKETPLACE_CATEGORIES } from '@/lib/data/marketplace-categories';

export const metadata: Metadata = {
  title: 'Marketplace Item • Briar Chapel Connect',
};

const CONDITION_LABELS: Record<string, string> = {
  new: 'New',
  like_new: 'Like new',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function MarketplaceDetailPage({ params }: PageProps) {
  const { id } = await params;
  if (!id) return notFound();

  const supabase = await createClient();
  type Row = Database['public']['Tables']['marketplace_items']['Row'];
  const { data: item, error } = await supabase
    .from('marketplace_items')
    .select('*')
    .eq('id', id)
    .single<Row>();
  if (error || !item) return notFound();

  const { userId: viewerId } = await auth();
  const isOwner = Boolean(viewerId && viewerId === item.user_id);
  // Admins can take down anyone's listing. This only shows the button;
  // DELETE /api/marketplace-items checks the role again.
  const isModerator = !isOwner && viewerId ? hasRole(await getUserRole(viewerId), 'admin') : false;

  const endsLabel = listingEndsLabel(item.created_at, item.expiry_warned_at);
  const price = Number(item.price || 0);
  const condition = CONDITION_LABELS[item.condition] ?? item.condition;
  const categoryLabel = MARKETPLACE_CATEGORIES.find((c) => c.value === item.category)?.label;
  const term = 'text-slate-600 dark:text-slate-400';
  const value = 'break-words text-slate-900 dark:text-white';

  return (
    <div className="flex-1 bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
      <SetBreadcrumbTitle value={item.title} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            {Array.isArray(item.images) && item.images.length > 1 ? (
              <MarketplaceImageCarousel images={item.images} alt={item.title} />
            ) : item.images?.[0] ? (
              <img
                src={item.images[0]}
                alt={item.title}
                className="aspect-square w-full rounded-2xl object-cover"
                width={1024}
                height={1024}
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-brand-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <ImageIcon className="h-10 w-10" aria-hidden />
                <span className="sr-only">No photo</span>
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <h1 className="text-4xl font-bold tracking-tight break-words text-slate-900 dark:text-white">{item.title}</h1>
            <p
              className={`mt-3 font-display text-3xl font-bold ${price > 0 ? 'text-slate-900 dark:text-white' : 'text-teal-700 dark:text-teal-300'}`}
            >
              {price > 0 ? `$${price.toFixed(0)}` : 'Free'}
            </p>
            {endsLabel ? <p className="mt-2 font-semibold text-rose-700 dark:text-rose-300">{endsLabel}</p> : null}

            <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 border-y border-slate-200 py-5 text-[17px] dark:border-slate-700">
              <dt className={term}>Condition</dt>
              <dd className={value}>{condition}</dd>
              {categoryLabel ? (
                <>
                  <dt className={term}>Category</dt>
                  <dd className={value}>{categoryLabel}</dd>
                </>
              ) : null}
              {item.location ? (
                <>
                  <dt className={term}>Pick up</dt>
                  <dd className={value}>{item.location}</dd>
                </>
              ) : null}
              {item.contact ? (
                <>
                  <dt className={term}>Contact</dt>
                  <dd className={value}>{item.contact}</dd>
                </>
              ) : null}
              <dt className={term}>Listed</dt>
              <dd className={value}>{formatPostTime(item.created_at)}</dd>
            </dl>

            {item.description ? (
              <p className="mt-6 text-lg whitespace-pre-wrap text-slate-800 dark:text-slate-200">{item.description}</p>
            ) : null}
            {isOwner || isModerator ? (
              <div className="mt-6">
                <DeleteMarketplaceItemButton id={item.id} title={item.title} moderating={isModerator} />
              </div>
            ) : null}
          </div>
        </div>
        <div className="mt-12">
          <CommentThread entityType="marketplace_item" entityId={item.id} />
        </div>
      </div>
    </div>
  );
}
