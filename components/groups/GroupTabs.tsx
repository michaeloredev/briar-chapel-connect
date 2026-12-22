import Link from 'next/link';
import { BarChart3, ClipboardList, MessageSquare, Users, type LucideIcon } from 'lucide-react';

export type GroupTab = 'discussion' | 'polls' | 'signups' | 'members';

export const GROUP_TABS: Array<{ value: GroupTab; label: string; icon: LucideIcon }> = [
  { value: 'discussion', label: 'Discussion', icon: MessageSquare },
  { value: 'polls', label: 'Polls', icon: BarChart3 },
  { value: 'signups', label: 'Sign-ups', icon: ClipboardList },
  { value: 'members', label: 'Members', icon: Users },
];

/** Tab bar for a group page. Tabs are links (?tab=), so each is server-rendered and shareable. */
export default function GroupTabs({
  groupId,
  active,
  counts,
}: {
  groupId: string;
  active: GroupTab;
  counts: Partial<Record<GroupTab, number>>;
}) {
  return (
    // No overflow scrolling here: the tabs' -mb-px overlap (which lays the
    // active underline over the border) would make it show a scrollbar.
    // flex-wrap moves a tab to a second row when the four don't fit.
    <nav aria-label="Group sections" className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-700">
      {GROUP_TABS.map(({ value, label, icon: Icon }) => {
        const isActive = value === active;
        const count = counts[value];
        return (
          <Link
            key={value}
            href={value === 'discussion' ? `/groups/${groupId}` : `/groups/${groupId}?tab=${value}`}
            scroll={false}
            aria-current={isActive ? 'page' : undefined}
            className={[
              '-mb-px inline-flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-[15px] font-semibold transition-colors sm:px-4',
              isActive
                ? 'border-brand-600 text-slate-900 dark:border-brand-200 dark:text-white'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white',
            ].join(' ')}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
            {count ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                {count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
