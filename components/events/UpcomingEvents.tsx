'use client';

import AgendaRow from '@/components/events/AgendaRow';
import { addDays, dayOfMonth, eventDayKeys, shortWeekday, siteToday } from '@/lib/utils/date';
import type { EventListItem } from './types';

const LIMIT = 12;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * What comes after the selected day, grouped by day, so an empty day still
 * points somewhere and the page reads as an agenda. Drawn from the events
 * the page already loaded, which reach about two months past the month on
 * screen.
 */
export default function UpcomingEvents({
  selectedYMD,
  events,
}: {
  selectedYMD: string;
  events: EventListItem[];
}) {
  // Never before today, even when the selected day is in the past.
  const after = [addDays(selectedYMD, 1), siteToday()].sort()[1];
  const upcoming = events
    .filter((e) => e.status !== 'cancelled')
    .map((e) => ({ event: e, firstDay: eventDayKeys(e.date, e.endDate)[0] }))
    .filter(({ firstDay }) => firstDay && firstDay >= after)
    .slice(0, LIMIT);

  if (upcoming.length === 0) return null;

  const groups: { ymd: string; events: EventListItem[] }[] = [];
  for (const { event, firstDay } of upcoming) {
    const last = groups[groups.length - 1];
    if (last?.ymd === firstDay) last.events.push(event);
    else groups.push({ ymd: firstDay, events: [event] });
  }

  return (
    <section aria-labelledby="coming-up" className="flex flex-col gap-3">
      <h2 id="coming-up" className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        Coming up
      </h2>
      <div className="flex flex-col gap-2">
        {groups.map((group) => (
          <section
            key={group.ymd}
            aria-label={`${shortWeekday(group.ymd)} ${MONTHS[Number(group.ymd.slice(5, 7)) - 1]} ${dayOfMonth(group.ymd)}`}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 sm:grid-cols-[4.5rem_minmax(0,1fr)]"
          >
            <div className="flex flex-col pt-3">
              <span className="font-display text-3xl leading-none font-bold text-slate-900 sm:text-4xl dark:text-white">
                {dayOfMonth(group.ymd)}
              </span>
              <span className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {shortWeekday(group.ymd)}, {MONTHS[Number(group.ymd.slice(5, 7)) - 1]}
              </span>
            </div>
            <ul>
              {group.events.map((event) => (
                <AgendaRow key={event.id} event={event} dayYMD={group.ymd} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
