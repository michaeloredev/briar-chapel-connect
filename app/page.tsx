import Link from 'next/link';
import { Briefcase, Calendar, ImageIcon, Lock, ShoppingBag, Users, type LucideIcon } from 'lucide-react';
import { eventsReader } from '@/lib/api/event-reader';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';
import WeekStrip, { type WeekDay } from '@/components/home/WeekStrip';
import {
  addDays,
  eventDayKeys,
  formatPostTime,
  formatTime,
  formatWeekRange,
  siteDayStart,
  siteToday,
  weekStart,
} from '@/lib/utils/date';
import { loadNewsFeed, newsReader } from '@/lib/api/news';
import { newsCategory } from '@/lib/data/news-categories';

const NEWS_PREVIEW_LIMIT = 3;
const LISTINGS_PREVIEW_LIMIT = 4;

type SearchParams = Promise<{ week?: string }>;

type Section = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  /** Icon color, light and dark. */
  iconColor: string;
};

const SECTIONS: Section[] = [
  {
    href: '/events',
    icon: Calendar,
    title: 'Events',
    description: 'Yard sales, meetups, block parties',
    iconColor: 'text-purple-600 dark:text-purple-400',
  },
  {
    href: '/groups',
    icon: Users,
    title: 'Groups and clubs',
    description: 'Golf, tennis, dog walkers, books',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  {
    href: '/marketplace',
    icon: ShoppingBag,
    title: 'Marketplace',
    description: 'Buy, sell and give away nearby',
    iconColor: 'text-teal-600 dark:text-teal-400',
  },
  {
    href: '/services',
    icon: Briefcase,
    title: 'Local services',
    description: 'Pros your neighbors recommend',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
];

/** The week's events, bucketed into its seven Briar Chapel days. */
async function loadWeek(startYMD: string, today: string): Promise<WeekDay[]> {
  const endYMD = addDays(startYMD, 7);
  const fromISO = siteDayStart(startYMD).toISOString();
  const toISO = siteDayStart(endYMD).toISOString();

  // Private groups' events show only to their members (and site admins).
  const supabase = await eventsReader();
  type Row = Database['public']['Tables']['events']['Row'];
  // Anything overlapping the week: starts before it ends, and ends (or, with
  // no end, starts) after it begins, so a multi-day event already under way
  // still shows.
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .neq('status', 'cancelled')
    .lt('event_date', toISO)
    .or(`end_date.gte."${fromISO}",and(end_date.is.null,event_date.gte."${fromISO}")`)
    .order('event_date', { ascending: true })
    .returns<Row[]>();
  if (error) {
    // Non-fatal: the strip shows an empty week
    console.error('Failed to load the week:', error.message);
  }

  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const ymd = addDays(startYMD, i);
    return { ymd, isToday: ymd === today, isPast: ymd < today, events: [] };
  });
  for (const event of data ?? []) {
    eventDayKeys(event.event_date, event.end_date).forEach((key, index) => {
      days
        .find((d) => d.ymd === key)
        ?.events.push({
          id: event.id,
          title: event.title,
          time: index === 0 ? formatTime(event.event_date) : 'Continues',
          category: event.category,
        });
    });
  }
  return days;
}

async function loadListings() {
  const supabase = await createClient();
  type Row = Database['public']['Tables']['marketplace_items']['Row'];
  const { data, error } = await supabase
    .from('marketplace_items')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(LISTINGS_PREVIEW_LIMIT)
    .returns<Row[]>();
  if (error) console.error('Failed to load listings:', error.message);
  return data ?? [];
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const { week } = await searchParams;
  const showNext = week === 'next';
  const today = siteToday();
  const startYMD = addDays(weekStart(today), showNext ? 7 : 0);

  // News is members-only: signed out, the reader is null and a teaser shows instead.
  const newsClient = await newsReader();
  const [days, listings, latestNews] = await Promise.all([
    loadWeek(startYMD, today),
    loadListings(),
    newsClient ? loadNewsFeed(newsClient, { limit: NEWS_PREVIEW_LIMIT }).then((feed) => feed.posts) : null,
  ]);

  const toggle = (active: boolean) =>
    `inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
      active
        ? 'bg-brand-600 text-white dark:bg-brand-200 dark:text-slate-900'
        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
    }`;
  const sectionHeading = 'font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem] dark:text-white';
  const sideLink = 'text-[15px] font-semibold text-brand-600 hover:underline dark:text-brand-300';

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-14 px-4 pt-10 pb-16 sm:px-6 sm:pt-12 lg:px-8">
      {/* The week */}
      <section aria-labelledby="week-heading" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1
              id="week-heading"
              className="font-display text-4xl leading-[1.05] font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white"
            >
              {showNext ? 'Next week in Briar Chapel' : 'This week in Briar Chapel'}
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-300">{formatWeekRange(startYMD)}</p>
          </div>
          <div className="flex items-center gap-4">
            <nav
              aria-label="Week"
              className="flex rounded-full border border-slate-200 bg-surface p-1 dark:border-slate-700 dark:bg-slate-800"
            >
              <Link href="/" aria-current={showNext ? undefined : 'page'} className={toggle(!showNext)} scroll={false}>
                This week
              </Link>
              <Link href="/?week=next" aria-current={showNext ? 'page' : undefined} className={toggle(showNext)} scroll={false}>
                Next week
              </Link>
            </nav>
            <Link href="/events" className={sideLink}>
              Full calendar
            </Link>
          </div>
        </div>
        <WeekStrip days={days} />
      </section>

      <div className="flex flex-wrap gap-12">
        {/* News */}
        <section aria-labelledby="news-heading" className="flex min-w-0 flex-[999_1_34rem] flex-col gap-2">
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 id="news-heading" className={sectionHeading}>
              From neighbors
            </h2>
            {latestNews ? (
              <Link href="/news?new=1" className={sideLink}>
                Write a post
              </Link>
            ) : null}
          </div>

          {latestNews === null ? (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-surface p-6 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-lg text-slate-900 dark:text-white">
                News, lost and found, safety alerts and recommendations from around Briar Chapel.
              </p>
              <p className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                <Lock className="h-3.5 w-3.5" aria-hidden />
                For signed-in neighbors only
              </p>
              {/* /news is protected: middleware sends a signed-out visitor to sign in, then back here. */}
              <Link
                href="/news"
                className="mt-1 inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:bg-brand-200 dark:text-slate-900 dark:hover:bg-brand-100 dark:focus-visible:ring-offset-slate-800"
              >
                Sign in to read
              </Link>
            </div>
          ) : latestNews.length === 0 ? (
            <p className="border-t border-slate-200 pt-5 text-slate-600 dark:border-slate-700 dark:text-slate-300">
              No posts yet.{' '}
              <Link href="/news?new=1" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
                Share something with your neighbors
              </Link>
              .
            </p>
          ) : (
            <ul className="border-t border-slate-200 dark:border-slate-700">
              {latestNews.map((post) => {
                const category = newsCategory(post.category);
                return (
                  <li key={post.id} className="border-b border-slate-200 dark:border-slate-700">
                    <Link
                      href={`/news/${post.id}`}
                      className="group flex flex-col gap-1.5 py-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      <span className={`self-start rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${category.chip}`}>
                        {category.label}
                      </span>
                      <span className="line-clamp-2 max-w-prose text-[17px] text-slate-900 group-hover:underline dark:text-white">
                        {post.content}
                      </span>
                      <span className="flex flex-wrap gap-x-3.5 text-sm text-slate-600 dark:text-slate-300">
                        <span>{post.author_name || 'Community member'}</span>
                        <span>{formatPostTime(post.created_at)}</span>
                        {post.comment_count > 0 ? (
                          <span>
                            {post.comment_count} {post.comment_count === 1 ? 'reply' : 'replies'}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Marketplace */}
        <section aria-labelledby="listings-heading" className="flex min-w-0 flex-[1_1_20rem] flex-col gap-2">
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 id="listings-heading" className={sectionHeading}>
              Just listed
            </h2>
            <Link href="/marketplace?new=1" className={sideLink}>
              List an item
            </Link>
          </div>
          {listings.length === 0 ? (
            <p className="border-t border-slate-200 pt-5 text-slate-600 dark:border-slate-700 dark:text-slate-300">
              Nothing for sale yet.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-4">
              {listings.map((item) => {
                const photo = item.images?.[0];
                return (
                  <li key={item.id}>
                    <Link
                      href={`/marketplace/${item.id}`}
                      className="group flex flex-col gap-2 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      {photo ? (
                        <img
                          src={photo}
                          alt=""
                          width={512}
                          height={512}
                          loading="lazy"
                          className="aspect-square w-full rounded-xl object-cover"
                        />
                      ) : (
                        <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-brand-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          <ImageIcon className="h-7 w-7" aria-hidden />
                        </span>
                      )}
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-slate-900 group-hover:underline dark:text-white">{item.title}</span>
                        <span
                          className={`shrink-0 font-bold ${
                            item.price > 0 ? 'text-slate-900 dark:text-white' : 'text-teal-700 dark:text-teal-300'
                          }`}
                        >
                          {item.price > 0 ? `$${item.price.toFixed(0)}` : 'Free'}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* The other sections, for anyone who scrolled past the nav */}
      <nav
        aria-label="Sections"
        className="grid gap-x-6 gap-y-5 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-700"
      >
        {SECTIONS.map(({ href, icon: Icon, title, description, iconColor }) => (
          <Link
            key={href}
            href={href}
            className="group flex gap-3.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${iconColor}`} aria-hidden />
            <span className="flex flex-col">
              <span className="font-semibold text-slate-900 group-hover:underline dark:text-white">{title}</span>
              <span className="text-sm text-slate-600 dark:text-slate-300">{description}</span>
            </span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
