export type EventCategory = {
  value: string;
  label: string;
  /** The category pill: a tint of the category color with darker text in it
   *  (lighter in dark mode). Same recipe as GroupTypePill and the news chips. */
  badgeClasses: string;
  dotClasses: string;
  /** Text in the category color, e.g. an event's time on the home page's week strip. */
  textClasses: string;
};

export const EVENT_CATEGORIES: EventCategory[] = [
  {
    value: 'yard_sale',
    label: 'Yard Sale',
    badgeClasses: 'bg-amber-100 font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
    dotClasses: 'bg-amber-500',
    textClasses: 'text-amber-600 dark:text-amber-400',
  },
  {
    value: 'group',
    label: 'Group',
    badgeClasses: 'bg-rose-100 font-medium text-rose-800 dark:bg-rose-900/50 dark:text-rose-200',
    dotClasses: 'bg-rose-500',
    textClasses: 'text-rose-600 dark:text-rose-400',
  },
  {
    value: 'meetup',
    label: 'Meetup',
    badgeClasses: 'bg-indigo-100 font-medium text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200',
    dotClasses: 'bg-indigo-500',
    textClasses: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    value: 'sports',
    label: 'Sports',
    badgeClasses: 'bg-teal-100 font-medium text-teal-800 dark:bg-teal-900/50 dark:text-teal-200',
    dotClasses: 'bg-teal-500',
    textClasses: 'text-teal-600 dark:text-teal-400',
  },
  {
    value: 'community',
    label: 'Community',
    badgeClasses: 'bg-purple-100 font-medium text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
    dotClasses: 'bg-purple-500',
    textClasses: 'text-purple-600 dark:text-purple-400',
  },
  {
    value: 'other',
    label: 'Other',
    badgeClasses: 'bg-slate-100 font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200',
    dotClasses: 'bg-slate-400',
    textClasses: 'text-slate-600 dark:text-slate-300',
  },
];

export function getCategoryMeta(category: string | undefined | null): EventCategory {
  const found =
    EVENT_CATEGORIES.find((c) => c.value === (category || '').trim()) ||
    EVENT_CATEGORIES.find((c) => c.value === 'other')!;
  return found;
}


