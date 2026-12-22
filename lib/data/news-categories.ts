import type { Database } from '@/lib/supabase/types';

export type NewsCategory = Database['public']['Tables']['news_posts']['Row']['category'];

/** Mirrors the news_posts_category_check constraint. */
export const NEWS_CATEGORIES: { value: NewsCategory; label: string; chip: string }[] = [
  {
    value: 'news',
    label: 'News',
    chip: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200',
  },
  {
    value: 'lost_found',
    label: 'Lost & Found',
    chip: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
  },
  {
    value: 'safety',
    label: 'Safety',
    chip: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
  },
  {
    value: 'recommendations',
    label: 'Recommendations',
    chip: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200',
  },
  {
    value: 'chatter',
    label: 'Chatter',
    chip: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  },
];

export function isNewsCategory(value: string): value is NewsCategory {
  return NEWS_CATEGORIES.some((c) => c.value === value);
}

export function newsCategory(value: string) {
  return NEWS_CATEGORIES.find((c) => c.value === value) ?? NEWS_CATEGORIES[NEWS_CATEGORIES.length - 1];
}

/** The longest post the database accepts (news_posts_content_check). */
export const MAX_NEWS_POST_LENGTH = 5000;
