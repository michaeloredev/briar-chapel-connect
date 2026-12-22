import Link from 'next/link';
import AgendaRow from '@/components/events/AgendaRow';
import { getCategoryMeta } from '@/lib/data/event-categories';
import { addDays, dayOfMonth, eventDayKeys, formatTime, shortWeekday, weekStart } from '@/lib/utils/date';
import type { EventListItem } from './types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_CHIPS = 3;

/** /events with the given state; every control on the page builds its link here so none drops another's. */
export function eventsHref(state: { month?: string; date?: string; cat?: string }, hash = ''): string {
  const sp = new URLSearchParams();
  if (state.month) sp.set('month', state.month);
  if (state.date) sp.set('date', state.date);
  if (state.cat) sp.set('cat', state.cat);
  const qs = sp.toString();
  return `/events${qs ? `?${qs}` : ''}${hash}`;
}

type DayEvent = { event: EventListItem; startsHere: boolean };

/** Every day key (YYYY-MM-DD) to the events on it, through eventDayKeys like the rest of the site. */
export function bucketByDay(events: EventListItem[]): Map<string, DayEvent[]> {
  const byDay = new Map<string, DayEvent[]>();
  for (const event of events) {
    const keys = eventDayKeys(event.date, event.endDate);
    keys.forEach((key, i) => {
      const list = byDay.get(key) ?? [];
      list.push({ event, startsHere: i === 0 });
      byDay.set(key, list);
    });
  }
  return byDay;
}

function Chip({ event, startsHere }: DayEvent) {
  const meta = getCategoryMeta(event.category);
  const cancelled = event.status === 'cancelled';
  return (
    <Link
      href={`/events/${event.id}`}
      title={event.title}
      className={[
        'flex min-w-0 flex-col rounded-md px-2 py-1 leading-tight transition-[filter] hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:brightness-110',
        meta.badgeClasses,
        cancelled ? 'opacity-60' : '',
      ].join(' ')}
    >
      <span className={`text-xs font-bold ${meta.textClasses}`}>
        {cancelled ? 'Cancelled' : startsHere ? formatTime(event.date) : 'Continues'}
      </span>
      <span className={`truncate text-[13px] font-normal text-slate-900 dark:text-white ${cancelled ? 'line-through' : ''}`}>
        {event.title}
      </span>
    </Link>
  );
}

/**
 * The events page's lead: the whole month as a wall calendar, Monday first
 * like the home page's week, with the events themselves in the days rather
 * than dots. A day's number selects it for the agenda below. From md up only;
 * phones get MonthAgenda.
 */
export function MonthBoard({
  viewedYM,
  selectedYMD,
  today,
  byDay,
  cat,
}: {
  viewedYM: string;
  selectedYMD: string;
  today: string;
  byDay: Map<string, DayEvent[]>;
  cat?: string;
}) {
  const first = `${viewedYM}-01`;
  const days: string[] = [];
  for (let d = weekStart(first); days.length < 42; d = addDays(d, 1)) {
    // Stop at the end of the week that holds the month's last day.
    if (days.length % 7 === 0 && days.length > 0 && d.slice(0, 7) !== viewedYM) break;
    days.push(d);
  }

  return (
    <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-surface md:block dark:border-slate-700 dark:bg-slate-800">
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-3 py-2.5 text-sm text-slate-600 dark:text-slate-400">
            {d}
          </div>
        ))}
      </div>
      <ol className="grid grid-cols-7">
        {days.map((ymd, i) => {
          const inMonth = ymd.slice(0, 7) === viewedYM;
          const isToday = ymd === today;
          const isSelected = ymd === selectedYMD;
          const isPast = ymd < today;
          const list = inMonth ? (byDay.get(ymd) ?? []) : [];
          const extra = list.length - MAX_CHIPS;
          return (
            <li
              key={ymd}
              aria-current={isToday ? 'date' : undefined}
              className={[
                'relative flex min-h-32 flex-col gap-1.5 p-2 lg:min-h-36',
                i % 7 ? 'border-l border-slate-200 dark:border-slate-700' : '',
                i >= 7 ? 'border-t border-slate-200 dark:border-slate-700' : '',
                !inMonth ? 'bg-slate-100/60 dark:bg-slate-900/30' : '',
                isToday ? 'bg-brand-100/70 shadow-[inset_0_4px_0_var(--color-brand-600)] dark:bg-slate-700/60 dark:shadow-[inset_0_4px_0_var(--color-brand-200)]' : '',
                isSelected ? 'outline-2 -outline-offset-2 outline-brand-600 dark:outline-brand-200' : '',
              ].join(' ')}
            >
              {inMonth ? (
                <Link
                  href={eventsHref({ month: viewedYM, date: ymd, cat }, '#day')}
                  scroll={false}
                  aria-label={`Show ${shortWeekday(ymd)} ${dayOfMonth(ymd)}`}
                  className={[
                    'flex items-baseline gap-1.5 self-start rounded-md px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    isPast && !isToday ? 'opacity-60' : '',
                  ].join(' ')}
                >
                  <span className="font-display text-2xl font-bold text-slate-900 hover:underline dark:text-white">{dayOfMonth(ymd)}</span>
                  {isToday ? <span className="text-sm font-bold text-slate-900 dark:text-white">Today</span> : null}
                </Link>
              ) : (
                <span className="px-1 font-display text-2xl font-bold text-slate-400 dark:text-slate-600" aria-hidden>
                  {dayOfMonth(ymd)}
                </span>
              )}
              <div className={`flex min-w-0 flex-col gap-1 ${isPast && !isToday ? 'opacity-60' : ''}`}>
                {list.slice(0, MAX_CHIPS).map((item) => (
                  <Chip key={item.event.id} {...item} />
                ))}
                {extra > 0 ? (
                  <Link
                    href={eventsHref({ month: viewedYM, date: ymd, cat }, '#day')}
                    scroll={false}
                    className="px-1 text-[13px] font-semibold text-brand-600 hover:underline dark:text-brand-300"
                  >
                    {extra} more
                  </Link>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Phones: the month as an agenda, only the days that have something on,
 * each under a large date. In the current month it starts from today.
 */
export function MonthAgenda({ viewedYM, today, byDay }: { viewedYM: string; today: string; byDay: Map<string, DayEvent[]> }) {
  const days = [...byDay.keys()]
    .filter((ymd) => ymd.slice(0, 7) === viewedYM && (viewedYM !== today.slice(0, 7) || ymd >= today))
    .sort();

  return (
    <div className="md:hidden">
      {days.length === 0 ? (
        <p className="border-t border-slate-200 pt-5 text-lg text-slate-600 dark:border-slate-700 dark:text-slate-300">
          Nothing else on the calendar this month.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {days.map((ymd) => (
            <section
              key={ymd}
              aria-label={`${shortWeekday(ymd)} ${dayOfMonth(ymd)}`}
              className={`grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 rounded-2xl ${ymd === today ? 'bg-brand-100/70 px-3 dark:bg-slate-800' : ''}`}
            >
              <div className="flex flex-col pt-3">
                <span className="font-display text-3xl leading-none font-bold text-slate-900 dark:text-white">{dayOfMonth(ymd)}</span>
                <span className={`mt-1 text-sm ${ymd === today ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                  {ymd === today ? 'Today' : shortWeekday(ymd)}
                </span>
              </div>
              <ul>
                {byDay.get(ymd)!.map(({ event }) => (
                  <AgendaRow key={event.id} event={event} dayYMD={ymd} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
