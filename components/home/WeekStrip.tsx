import Link from 'next/link';
import RoleGate from '@/components/auth/RoleGate';
import { getCategoryMeta } from '@/lib/data/event-categories';
import { dayOfMonth, shortWeekday } from '@/lib/utils/date';

export type WeekEvent = {
  id: string;
  title: string;
  /** "6:30 PM", or "Continues" on the later days of a multi-day event. */
  time: string;
  category: string | null;
};

export type WeekDay = {
  ymd: string;
  isToday: boolean;
  isPast: boolean;
  events: WeekEvent[];
};

function EventChip({ event, large = false }: { event: WeekEvent; large?: boolean }) {
  const meta = getCategoryMeta(event.category);
  return (
    <Link
      href={`/events/${event.id}`}
      className={`flex flex-col rounded-lg px-2.5 py-2 transition-[filter] hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:brightness-110 ${meta.badgeClasses}`}
    >
      <span className={`text-[13px] font-bold ${meta.tileClasses}`}>{event.time}</span>
      <span className={`${large ? 'text-base' : 'text-sm'} leading-snug font-normal text-slate-900 dark:text-white`}>
        {event.title}
      </span>
    </Link>
  );
}

function AddEventLink() {
  return (
    <RoleGate minimum="admin">
      <Link href="/events?new=1" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
        Add an event
      </Link>
    </RoleGate>
  );
}

/**
 * The home page's lead: one week, Monday to Sunday. From md up it is seven
 * columns; on a phone it becomes a list of only the days that have something
 * on, with the empty ones named in a line underneath.
 */
export default function WeekStrip({ days }: { days: WeekDay[] }) {
  const emptyDays = days.filter((d) => d.events.length === 0 && !d.isPast);
  const upcoming = days.filter((d) => !d.isPast);
  const weekIsEmpty = upcoming.length > 0 && emptyDays.length === upcoming.length;

  return (
    <>
      {/* Seven columns */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-surface md:block dark:border-slate-700 dark:bg-slate-800">
        <ol className="grid min-w-[56rem] grid-cols-7">
          {days.map((day, i) => (
            <li
              key={day.ymd}
              aria-current={day.isToday ? 'date' : undefined}
              className={[
                'flex flex-col gap-2.5 px-3 pb-5',
                i > 0 ? 'border-l border-slate-200 dark:border-slate-700' : '',
                day.isToday ? 'border-t-4 border-t-brand-600 bg-brand-100/60 pt-3 dark:border-t-brand-200 dark:bg-slate-700/60' : 'pt-4',
                day.isPast ? 'opacity-60' : '',
              ].join(' ')}
            >
              <h3 className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-white">{dayOfMonth(day.ymd)}</span>
                <span className={`text-sm ${day.isToday ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                  {day.isToday ? 'Today' : shortWeekday(day.ymd)}
                </span>
              </h3>
              {day.events.length ? (
                day.events.map((event) => <EventChip key={`${event.id}-${day.ymd}`} event={event} />)
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Nothing planned.</p>
              )}
            </li>
          ))}
        </ol>
      </div>
      {weekIsEmpty ? (
        <p className="hidden text-slate-600 md:block dark:text-slate-300">
          Nothing on the calendar yet. <AddEventLink />
        </p>
      ) : null}

      {/* Phone: the days that have something on */}
      <div className="flex flex-col gap-1 md:hidden">
        <ol className="flex flex-col gap-1">
          {days
            .filter((d) => d.events.length > 0 && !d.isPast)
            .map((day) => (
              <li
                key={day.ymd}
                aria-current={day.isToday ? 'date' : undefined}
                className={`grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 rounded-2xl px-3 py-3.5 ${
                  day.isToday ? 'bg-brand-100/70 dark:bg-slate-800' : ''
                }`}
              >
                <h3 className="flex flex-col">
                  <span className="font-display text-3xl leading-tight font-bold text-slate-900 dark:text-white">
                    {dayOfMonth(day.ymd)}
                  </span>
                  <span className={`text-sm ${day.isToday ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                    {day.isToday ? 'Today' : shortWeekday(day.ymd)}
                  </span>
                </h3>
                <div className="flex flex-col gap-2">
                  {day.events.map((event) => (
                    <EventChip key={`${event.id}-${day.ymd}`} event={event} large />
                  ))}
                </div>
              </li>
            ))}
        </ol>
        {weekIsEmpty ? (
          <p className="px-3 text-slate-600 dark:text-slate-300">
            Nothing on the calendar yet. <AddEventLink />
          </p>
        ) : emptyDays.length ? (
          <p className="px-3 text-sm text-slate-600 dark:text-slate-300">
            Nothing planned {listDays(emptyDays.map((d) => (d.isToday ? 'today' : longWeekday(d.ymd))))}.{' '}
            <AddEventLink />
          </p>
        ) : null}
      </div>
    </>
  );
}

function longWeekday(ymd: string): string {
  return { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[
    shortWeekday(ymd)
  ]!;
}

/** "Monday", "Monday or Friday", "Monday, Wednesday or Friday". */
function listDays(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}
