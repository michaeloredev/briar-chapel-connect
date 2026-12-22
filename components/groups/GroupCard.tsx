import Link from 'next/link';
import { CalendarDays, Lock, Users } from 'lucide-react';
import { groupIconMeta } from '@/lib/data/group-icon-meta';
import { GROUP_TYPES } from '@/lib/data/group-types';
import { formatDateRange } from '@/lib/utils/date';
import JoinGroupButton from './JoinGroupButton';
import GroupTypePill from '@/components/groups/GroupTypePill';

export type GroupCardProps = {
  id: string;
  title: string;
  description?: string;
  location?: string | null;
  type: string;
  imageUrl?: string | null;
  /** Chosen icon key; falls back to the type's icon. */
  icon?: string | null;
  isMember?: boolean;
  /** Members-only; non-members ask to join from the group's page. */
  isPrivate?: boolean;
  /** Owners can't leave, so they get no Leave button. */
  isOwner?: boolean;
  memberCount?: number;
  /** The group's next event on the calendar, if any. */
  nextEvent?: { title: string; date: string } | null;
};

/**
 * A group in the list: a band in its type's color carrying its logo or icon,
 * then the name, what it is, how many belong and what it does next. The title
 * link stretches over the whole card through its ::after; the Join button
 * sits above it (relative z-10) to stay clickable on its own.
 */
export default function GroupCard({
  id,
  title,
  description,
  type,
  imageUrl,
  icon,
  isMember = false,
  isPrivate = false,
  isOwner = false,
  memberCount,
  nextEvent,
}: GroupCardProps) {
  const avatar = groupIconMeta({ type, icon });
  const Icon = avatar.icon;
  const band = GROUP_TYPES.find((t) => t.value === type)?.chip ?? 'bg-slate-100 dark:bg-slate-700';

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-surface transition-colors hover:border-brand-300 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500">
      <div className={`flex h-12 items-end px-5 sm:px-6 ${band}`}>
        <span className="flex h-16 w-16 translate-y-1/2 items-center justify-center overflow-hidden rounded-2xl border-4 border-surface bg-surface dark:border-slate-800 dark:bg-slate-800">
          {imageUrl ? (
            <img src={imageUrl} alt="" className="h-full w-full object-cover" width={64} height={64} />
          ) : (
            <Icon className={['h-8 w-8', avatar.color].join(' ')} aria-hidden />
          )}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pt-11 pb-5 sm:px-6">
        <h3>
          <Link
            href={`/groups/${id}`}
            className="font-display text-2xl leading-tight font-bold text-slate-900 group-hover:underline focus:outline-none after:absolute after:inset-0 dark:text-white"
          >
            {title}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <GroupTypePill type={type} />
          {isPrivate ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[13px] font-medium text-slate-800 dark:bg-slate-700 dark:text-slate-100">
              <Lock className="h-3 w-3" aria-hidden />
              Private
            </span>
          ) : null}
          {isMember ? (
            <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[13px] font-semibold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
              {isOwner ? 'Owner' : 'Member'}
            </span>
          ) : null}
        </div>

        {description ? <p className="mt-3 line-clamp-2 text-slate-700 dark:text-slate-200">{description}</p> : null}

        <dl className="mt-4 flex flex-col gap-1.5 text-[15px] text-slate-700 dark:text-slate-300">
          {memberCount !== undefined ? (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Members</dt>
              <Users className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
              <dd>{memberCount === 1 ? '1 member' : `${memberCount} members`}</dd>
            </div>
          ) : null}
          {nextEvent ? (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Next event</dt>
              <CalendarDays className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
              <dd className="min-w-0 truncate">
                <span className="font-semibold text-slate-900 dark:text-white">{formatDateRange(nextEvent.date, null)}</span>{' '}
                {nextEvent.title}
              </dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-auto pt-5">
          {isPrivate && !isMember ? (
            // Asking to join takes a note, so it happens on the group's page;
            // the whole card already links there.
            <span
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-brand-600 px-4 text-sm font-semibold text-brand-600 dark:border-brand-300 dark:text-brand-300"
              aria-hidden
            >
              <Lock className="h-3.5 w-3.5" />
              Request to join
            </span>
          ) : isOwner ? null : (
            <JoinGroupButton groupId={id} isMember={isMember} className="relative z-10" />
          )}
        </div>
      </div>
    </article>
  );
}
