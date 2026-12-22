import type { Metadata } from 'next';
import { eventsReader } from '@/lib/api/event-reader';
import type { Database } from '@/lib/supabase/types';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import EventList from '@/components/events/EventList';
import UpcomingEvents from '@/components/events/UpcomingEvents';
import { MonthAgenda, MonthBoard, bucketByDay, eventsHref } from '@/components/events/MonthBoard';
import { SignedIn } from '@clerk/nextjs';
import EventFormDialog from '@/components/events/EventFormDialog';
import RoleGate from '@/components/auth/RoleGate';
import { EVENT_CATEGORIES } from '@/lib/data/event-categories';
import { addDays, eventDayKeys, formatMonthHeading, isValidYM, isValidYMD, parseYM, siteDayStart, siteToday } from '@/lib/utils/date';

export const metadata: Metadata = {
  title: 'Events • Briar Chapel Connect',
  description: 'Discover community events in Briar Chapel',
};

type SearchParams = Promise<{ date?: string; month?: string; cat?: string; new?: string }>;

/** First day (YYYY-MM-DD) of the month `delta` months from `ym`. */
function monthStart(ym: string, delta: number): string {
  const { year, month } = parseYM(ym);
  const d = new Date(Date.UTC(year, month + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const { date, month, cat: rawCat, new: newParam } = await searchParams;
  const openNew = newParam === '1';
  const cat = EVENT_CATEGORIES.some((c) => c.value === rawCat) ? rawCat : undefined;

  // The URL is the single source of truth for both the selected day and the
  // month on screen, so the calendar and the list can never disagree. With
  // no day in the URL, "today" is Briar Chapel's today -- the same on the
  // server and in every browser, so nothing needs correcting after load.
  const selectedYMD = isValidYMD(date) ? date : siteToday();
  const viewedYM = isValidYM(month) ? month : selectedYMD.slice(0, 7);

  // Load a window around the month on screen so its dots are populated,
  // stretched to cover the selected day: paging months away from it must not
  // leave its list reading "No events scheduled" for want of data.
  // Keys are YYYY-MM-DD, so string order is date order.
  const from = [monthStart(viewedYM, -1), selectedYMD].sort()[0];
  const until = [monthStart(viewedYM, 2), addDays(selectedYMD, 1)].sort()[1];
  const fromISO = siteDayStart(from).toISOString();
  const untilISO = siteDayStart(until).toISOString();

  // Overlap, not start date: an event that began before the window but is
  // still running inside it belongs on these days too.
  // Private groups' events show only to their members (and site admins).
  const supabase = await eventsReader();
  type Row = Database['public']['Tables']['events']['Row'];
  const { data: rows, error } = await supabase
    .from('events')
    .select('*')
    .lt('event_date', untilISO)
    .or(`end_date.gte."${fromISO}",and(end_date.is.null,event_date.gte."${fromISO}")`)
    .order('event_date', { ascending: true })
    .returns<Row[]>();
  if (error) {
    // Non-fatal: fall back to empty
    console.error('Failed to load events:', error.message);
  }

  const allEvents = (rows ?? []).map((e) => ({
    id: e.id,
    title: e.title,
    description: e.description,
    date: e.event_date,
    endDate: e.end_date ?? null,
    location: e.location,
    status: e.status,
    category: e.category,
    // Carried so the edit form can round-trip it; without it an edit from the
    // day list would submit a blank address and wipe the stored one.
    address: e.address ?? null,
  }));

  const events = cat ? allEvents.filter((e) => (e.category || 'other') === cat) : allEvents;
  const byDay = bucketByDay(events);
  const today = siteToday();

  const { year, month: monthIndex } = parseYM(viewedYM);
  const [monthName, yearText] = formatMonthHeading(year, monthIndex).split(' ');
  const prevYM = monthStart(viewedYM, -1).slice(0, 7);
  const nextYM = monthStart(viewedYM, 1).slice(0, 7);
  const inMonth = events.filter(
    (e) => e.status !== 'cancelled' && eventDayKeys(e.date, e.endDate)[0]?.slice(0, 7) === viewedYM,
  ).length;
  const catLabel = EVENT_CATEGORIES.find((c) => c.value === cat)?.label.toLowerCase();
  const summary = inMonth
    ? `${inMonth} ${catLabel ? `${catLabel} ` : ''}${inMonth === 1 ? 'event' : 'events'} in ${monthName}`
    : `Nothing ${catLabel ? `in ${catLabel} ` : ''}on the calendar for ${monthName} yet`;

  const navButton =
    'inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-surface text-slate-800 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';
  const chip = (active: boolean) =>
    [
      'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
      active
        ? 'border-brand-600 bg-brand-600 font-semibold text-white dark:border-brand-200 dark:bg-brand-200 dark:text-slate-900'
        : 'border-slate-200 bg-surface text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    ].join(' ');

  return (
    <div className="flex-1 bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div>
            <h1 className="flex flex-wrap items-baseline gap-x-4 text-6xl font-bold tracking-tight text-slate-900 sm:text-7xl dark:text-white">
              {monthName}
              <span className="font-sans text-3xl font-normal tracking-normal text-slate-500 sm:text-4xl dark:text-slate-400">{yearText}</span>
            </h1>
            <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">{summary}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {viewedYM !== today.slice(0, 7) || selectedYMD !== today ? (
              <Link
                href={eventsHref({ cat })}
                className="inline-flex min-h-11 items-center rounded-full border border-slate-200 bg-surface px-5 font-semibold text-slate-800 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Today
              </Link>
            ) : null}
            <Link href={eventsHref({ month: prevYM, cat })} scroll={false} aria-label="Previous month" className={navButton}>
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </Link>
            <Link href={eventsHref({ month: nextYM, cat })} scroll={false} aria-label="Next month" className={navButton}>
              <ChevronRight className="h-5 w-5" aria-hidden />
            </Link>
            <SignedIn>
              <RoleGate minimum="admin">
                <span className="ml-2">
                  <EventFormDialog defaultOpen={openNew} />
                </span>
              </RoleGate>
            </SignedIn>
          </div>
        </header>

        <nav
          aria-label="Category"
          className="-mx-4 mt-8 mb-6 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          <Link href={eventsHref({ month: viewedYM, date, cat: undefined })} scroll={false} aria-current={!cat ? 'page' : undefined} className={chip(!cat)}>
            All
          </Link>
          {EVENT_CATEGORIES.map((c) => (
            <Link
              key={c.value}
              href={eventsHref({ month: viewedYM, date, cat: c.value })}
              scroll={false}
              aria-current={cat === c.value ? 'page' : undefined}
              className={chip(cat === c.value)}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${c.dotClasses}`} aria-hidden />
              {c.label}
            </Link>
          ))}
        </nav>

        <MonthBoard viewedYM={viewedYM} selectedYMD={selectedYMD} today={today} byDay={byDay} cat={cat} />
        <MonthAgenda viewedYM={viewedYM} today={today} byDay={byDay} />

        <div id="day" className="mt-12 hidden scroll-mt-24 gap-12 md:grid lg:grid-cols-2">
          <EventList selectedYMD={selectedYMD} events={events} />
          <UpcomingEvents selectedYMD={selectedYMD} events={events} />
        </div>
      </div>
    </div>
  );
}
