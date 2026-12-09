import Link from 'next/link';
import RoleGate from '@/components/auth/RoleGate';
import EventFormDialog from '@/components/events/EventFormDialog';
import { getCategoryMeta } from '@/lib/data/event-categories';
import { eventDayKeys, formatDateRange, formatTime } from '@/lib/utils/date';
import type { EventListItem } from './types';

/**
 * One event in an agenda: its time, then title and place, then its category.
 * The title link stretches over the whole row through its ::after, so the
 * row is the click target; the admin edit control sits above it (relative
 * z-10) to stay clickable on its own.
 *
 * `dayYMD` is the day the row is listed under: an event that started earlier
 * says "Continues" there instead of repeating its start time.
 */
export default function AgendaRow({
  event,
  dayYMD,
  showDescription = false,
  editable = false,
}: {
  event: EventListItem;
  dayYMD: string;
  showDescription?: boolean;
  editable?: boolean;
}) {
  const cancelled = event.status === 'cancelled';
  const meta = getCategoryMeta(event.category || 'other');
  const days = eventDayKeys(event.date, event.endDate);
  const startsHere = days[0] === dayYMD;
  const multiDay = days.length > 1;

  return (
    <li className="group relative grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-1 border-t border-slate-200 py-4 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto] dark:border-slate-700 has-[a:focus-visible]:rounded-lg has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand-500">
      <span className="pt-0.5 text-[15px] font-bold text-slate-900 dark:text-white">
        {startsHere ? formatTime(event.date) : 'Continues'}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <Link
          href={`/events/${event.id}`}
          className={[
            'text-[17px] focus:outline-none after:absolute after:inset-0 group-hover:underline',
            cancelled ? 'text-slate-500 line-through dark:text-slate-400' : 'text-slate-900 dark:text-white',
          ].join(' ')}
        >
          {event.title}
        </Link>
        <span className="flex flex-wrap gap-x-3.5 gap-y-0.5 text-sm text-slate-600 dark:text-slate-300">
          <span>{event.location}</span>
          {multiDay ? <span>{formatDateRange(event.date, event.endDate)}</span> : null}
        </span>
        {showDescription && event.description ? (
          <p className="mt-1 line-clamp-2 max-w-prose text-sm text-slate-700 dark:text-slate-300">{event.description}</p>
        ) : null}
      </div>
      <div className="relative z-10 col-start-2 flex flex-wrap items-center gap-2 self-start sm:col-start-3 sm:row-start-1 sm:justify-end">
        {cancelled ? (
          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[13px] font-semibold text-red-800 dark:bg-red-900/50 dark:text-red-200">
            Cancelled
          </span>
        ) : null}
        <span className={`rounded-full px-2.5 py-0.5 text-[13px] ${meta.badgeClasses}`}>{meta.label}</span>
        {editable ? (
          // Hides the control only -- PATCH /api/events enforces admin.
          <RoleGate minimum="admin">
            <EventFormDialog
              event={{
                id: event.id,
                title: event.title,
                description: event.description,
                category: event.category ?? null,
                event_date: event.date,
                end_date: event.endDate,
                location: event.location,
                address: event.address ?? null,
                status: event.status,
              }}
            />
          </RoleGate>
        ) : null}
      </div>
    </li>
  );
}
