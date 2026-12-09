import Link from 'next/link';
import { MARKETPLACE_CATEGORIES, marketplaceListHref } from '@/lib/data/marketplace-categories';

type Props = {
  q?: string;
  category?: string;
  condition?: string;
  min?: string;
  max?: string;
};

/**
 * The categories as a row of chips. Each is a plain link that keeps the
 * other filters, so it works without JavaScript and the back button steps
 * through them.
 */
export default function MarketplaceCategoryFilter({ q = '', category = '', condition = '', min = '', max = '' }: Props) {
  const options = [{ value: '', label: 'All' }, ...MARKETPLACE_CATEGORIES];
  return (
    <nav aria-label="Category" className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
      {options.map((option) => {
        const active = option.value === category;
        return (
          <Link
            key={option.value || 'all'}
            href={marketplaceListHref({ q, category: option.value, condition, min, max })}
            aria-current={active ? 'page' : undefined}
            scroll={false}
            className={[
              'inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
              active
                ? 'border-brand-600 bg-brand-600 font-semibold text-white dark:border-brand-200 dark:bg-brand-200 dark:text-slate-900'
                : 'border-slate-200 bg-surface text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
            ].join(' ')}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
