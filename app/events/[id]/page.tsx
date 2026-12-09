import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, MapPin, Users } from 'lucide-react';
import { eventsReader } from '@/lib/api/event-reader';
import type { Database } from '@/lib/supabase/types';
import { getCategoryMeta } from '@/lib/data/event-categories';
import { formatDateRange } from '@/lib/utils/date';
import RoleGate from '@/components/auth/RoleGate';
import EventFormDialog from '@/components/events/EventFormDialog';
import AdminDeleteButton from '@/components/common/AdminDeleteButton';
import CommentThread from '@/components/forum/CommentThread';
import SetBreadcrumbTitle from '@/components/common/SetBreadcrumbTitle';

export const metadata: Metadata = {
  title: 'Event • Briar Chapel Connect',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;
  if (!id) return notFound();

  // A private group's event is a 404 to anyone outside the group.
  const supabase = await eventsReader();
  type Row = Database['public']['Tables']['events']['Row'];
  const { data: event, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .maybeSingle<Row>();

  // maybeSingle rather than single: a missing row is a 404, not a 500. A
  // malformed uuid errors at the database, which lands here too.
  if (error || !event) return notFound();

  let groupTitle: string | null = null;
  if (event.group_id) {
    const { data: group } = await supabase
      .from('groups')
      .select('title')
      .eq('id', event.group_id)
      .maybeSingle<{ title: string }>();
    groupTitle = group?.title ?? null;
  }

  const meta = getCategoryMeta(event.category);
  const isCancelled = event.status === 'cancelled';

  return (
    <div className="flex-1 bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
      <SetBreadcrumbTitle value={event.title} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={['rounded-full px-2.5 py-0.5 text-[13px]', meta.badgeClasses].join(' ')}>
                {meta.label}
              </span>
              {isCancelled ? (
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[13px] font-semibold text-red-800 dark:bg-red-900/50 dark:text-red-200">
                  Cancelled
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 text-4xl font-bold tracking-tight break-words text-slate-900 sm:text-5xl dark:text-white">
              {event.title}
            </h1>
          </div>

          {/* Hides the controls only -- PATCH and DELETE /api/events enforce admin. */}
          <RoleGate minimum="admin">
            <div className="flex items-start gap-2">
              <EventFormDialog
                event={{
                  id: event.id,
                  title: event.title,
                  description: event.description,
                  category: event.category,
                  event_date: event.event_date,
                  end_date: event.end_date,
                  location: event.location,
                  address: event.address,
                  status: event.status,
                }}
              />
              <AdminDeleteButton
                endpoint="/api/events"
                id={event.id}
                redirectTo="/events"
                noun="event"
                name={event.title}
                consequence="Its RSVPs and comments will be deleted too."
              />
            </div>
          </RoleGate>
        </div>

        <dl className="mt-8 grid gap-6 border-y border-slate-200 py-6 sm:grid-cols-2 dark:border-slate-700">
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div>
              <dt className="text-sm text-slate-600 dark:text-slate-400">When</dt>
              <dd className="text-[17px] text-slate-900 dark:text-white">
                {formatDateRange(event.event_date, event.end_date)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div>
              <dt className="text-sm text-slate-600 dark:text-slate-400">Where</dt>
              <dd className="text-[17px] text-slate-900 dark:text-white">{event.location}</dd>
              {event.address ? (
                <dd className="text-slate-600 dark:text-slate-300">{event.address}</dd>
              ) : null}
            </div>
          </div>

          {event.group_id ? (
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
              <div>
                <dt className="text-sm text-slate-600 dark:text-slate-400">Group</dt>
                <dd className="text-[17px]">
                  <Link
                    href={`/groups/${event.group_id}`}
                    className="text-brand-600 dark:text-brand-300 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-500 rounded"
                  >
                    {groupTitle ?? 'View group'}
                  </Link>
                </dd>
              </div>
            </div>
          ) : null}
        </dl>

        {event.description ? (
          <p className="mt-8 max-w-prose text-lg whitespace-pre-wrap text-slate-800 dark:text-slate-200">{event.description}</p>
        ) : null}

        <div className="mt-12">
          <CommentThread entityType="event" entityId={event.id} />
        </div>
      </div>
    </div>
  );
}
