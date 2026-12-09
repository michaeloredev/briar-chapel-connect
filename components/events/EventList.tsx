'use client';

import AgendaRow from '@/components/events/AgendaRow';
import { eventDayKeys, formatDayHeading, siteToday } from '@/lib/utils/date';
import type { EventListItem } from './types';

/** The selected day's events, as agenda rows. */
export default function EventList({
  selectedYMD,
  events,
}: {
  selectedYMD: string;
  events: EventListItem[];
}) {
  // The selected day arrives already validated from the page, and day
  // bucketing runs through the same helper the calendar dots use, so a day
  // with a dot always has matching entries here.
  const filtered = events.filter((e) => eventDayKeys(e.date, e.endDate).includes(selectedYMD));
  const isToday = selectedYMD === siteToday();

  return (
    <section aria-labelledby="day-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="day-heading" className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {formatDayHeading(selectedYMD)}
        </h2>
        {isToday ? (
          <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-[13px] font-semibold text-white dark:bg-brand-200 dark:text-slate-900">
            Today
          </span>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <p className="border-t border-slate-200 pt-4 text-slate-600 dark:border-slate-700 dark:text-slate-300">
          Nothing planned this day.
        </p>
      ) : (
        <ul className="border-b border-slate-200 dark:border-slate-700">
          {filtered.map((e) => (
            <AgendaRow key={e.id} event={e} dayYMD={selectedYMD} showDescription editable />
          ))}
        </ul>
      )}
    </section>
  );
}
