import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserRole, hasRole } from '@/lib/auth/roles';
import { authorNames } from '@/lib/api/user-names';
import GroupReviewButtons from '@/components/groups/GroupReviewButtons';
import type { Database } from '@/lib/supabase/types';
import { GROUP_TYPES } from '@/lib/data/group-types';
import GroupFormDialog from '@/components/groups/GroupFormDialog';
import { SignedIn, SignInButton } from '@clerk/nextjs';
import GroupCard from '@/components/groups/GroupCard';
import { PageHeader } from '@/components/common/PageHeader';
import { auth } from '@clerk/nextjs/server';

export const metadata: Metadata = {
  title: 'Groups & Clubs • Briar Chapel Connect',
  description: 'Join groups and clubs in Briar Chapel',
};

type SearchParams = Promise<{ type?: string; mine?: string }>;

/** /groups with the given filters; the two filters combine. */
function groupsHref(type: string, mine: boolean): string {
  const sp = new URLSearchParams();
  if (type) sp.set('type', type);
  if (mine) sp.set('mine', '1');
  const qs = sp.toString();
  return qs ? `/groups?${qs}` : '/groups';
}

export default async function GroupsPage({ searchParams }: { searchParams: SearchParams }) {
  const { type: rawType = '', mine = '' } = await searchParams;
  const type = GROUP_TYPES.some((t) => t.value === rawType) ? rawType : '';
  const mineSelected = mine === '1' || mine.toLowerCase() === 'true';
  const { userId, getToken } = await auth();
  const sessionToken = await getToken();
  const supabase = await createClient(sessionToken || undefined);
  type Row = Database['public']['Tables']['groups']['Row'];

  // Every membership of the current user: drives both the Join/Leave state on
  // each card and the "My groups" filter.
  let memberIds = new Set<string>();
  let ownedIds = new Set<string>();
  if (userId) {
    type MemRow = Database['public']['Tables']['group_members']['Row'];
    const { data: memberships, error: memErr } = await supabase
      .from('group_members')
      .select('group_id, role')
      .eq('user_id', userId)
      .returns<Pick<MemRow, 'group_id' | 'role'>[]>();
    if (memErr) console.error('Failed to load memberships:', memErr.message);
    memberIds = new Set((memberships ?? []).map((m) => m.group_id));
    ownedIds = new Set((memberships ?? []).filter((m) => m.role === 'owner').map((m) => m.group_id));
  }

  // Proposals waiting for approval. Public RLS hides them, so they come
  // through the service role: every one for a superadmin to review, or just
  // the viewer's own so they can see theirs is waiting.
  const siteRole = userId ? await getUserRole(userId) : null;
  const isSiteAdmin = siteRole !== null && hasRole(siteRole, 'admin');
  const isSuperadmin = siteRole !== null && hasRole(siteRole, 'superadmin');
  let pending: Array<Row & { proposer: string }> = [];
  if (userId) {
    let pendingQuery = createAdminClient().from('groups').select('*').eq('status', 'pending').order('created_at');
    if (!isSuperadmin) pendingQuery = pendingQuery.eq('user_id', userId);
    const { data, error } = await pendingQuery.returns<Row[]>();
    if (error) console.error('Failed to load pending groups:', error.message);
    const names = await authorNames((data ?? []).map((g) => g.user_id));
    pending = (data ?? []).map((g) => ({ ...g, proposer: names.get(g.user_id) ?? 'A neighbor' }));
  }

  let groups: Row[] = [];
  const needsSignIn = mineSelected && !userId;
  if (!needsSignIn && !(mineSelected && memberIds.size === 0)) {
    let query = supabase.from('groups').select('*').eq('status', 'active').order('created_at', { ascending: false });
    if (type) query = query.eq('type', type);
    if (mineSelected) query = query.in('id', [...memberIds]);
    const { data, error } = await query.returns<Row[]>();
    if (error) console.error('Failed to load groups:', error.message);
    groups = data ?? [];
  }

  const typeLabel = GROUP_TYPES.find((t) => t.value === type)?.label;
  const heading = [mineSelected ? 'My' : 'All', typeLabel ?? '', 'groups'].filter(Boolean).join(' ');

  return (
    <div className="flex-1 bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <PageHeader
          title="Groups and clubs"
          description="Find your people: golf, tennis, dog walkers, book clubs and more."
          actions={
            <SignedIn>
              {/* Anyone can propose; a site admin's group skips review. */}
              <GroupFormDialog proposal={!isSiteAdmin} />
            </SignedIn>
          }
        />

        {pending.length > 0 ? (
          <section
            aria-labelledby="pending-groups-heading"
            className="mb-10 rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-6 dark:border-amber-800 dark:bg-amber-900/30"
          >
            <h2 id="pending-groups-heading" className="inline-flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
              <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden />
              {isSuperadmin ? `Waiting for review (${pending.length})` : 'Your proposed groups'}
            </h2>
            {!isSuperadmin ? (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                A site superadmin will review these. They appear to everyone once approved.
              </p>
            ) : null}
            <ul className="mt-4 flex flex-col gap-3">
              {pending.map((g) => (
                <li
                  key={g.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-surface p-4 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/groups/${g.id}`}
                      className="font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-200"
                    >
                      {g.title}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {GROUP_TYPES.find((t) => t.value === g.type)?.label ?? g.type}
                      {g.is_private ? ' · Private' : ''}
                      {isSuperadmin ? ` · Proposed by ${g.proposer}` : ''}
                      {' · '}
                      {new Date(g.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  {isSuperadmin ? (
                    <GroupReviewButtons groupId={g.id} title={g.title} />
                  ) : (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                      Pending approval
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Filters: type chips, then whose groups */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <nav
            aria-label="Group type"
            className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {[{ value: '', label: 'All', icon: Users, colorClasses: { icon: '' } }, ...GROUP_TYPES].map((t) => {
              const active = t.value === type;
              const Icon = t.icon;
              return (
                <Link
                  key={t.value || 'all'}
                  href={groupsHref(t.value, mineSelected)}
                  aria-current={active ? 'page' : undefined}
                  scroll={false}
                  className={[
                    'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    active
                      ? 'border-brand-600 bg-brand-600 font-semibold text-white dark:border-brand-200 dark:bg-brand-200 dark:text-slate-900'
                      : 'border-slate-200 bg-surface text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
                  ].join(' ')}
                >
                  <Icon className={['h-4 w-4', active ? '' : t.colorClasses.icon].join(' ')} aria-hidden />
                  {t.label}
                </Link>
              );
            })}
          </nav>

          <div
            role="group"
            aria-label="Whose groups"
            className="inline-flex shrink-0 self-start rounded-full border border-slate-200 bg-surface p-1 dark:border-slate-700 dark:bg-slate-800"
          >
            {[
              { label: 'All groups', mine: false },
              { label: 'My groups', mine: true },
            ].map((opt) => {
              const active = opt.mine === mineSelected;
              return (
                <Link
                  key={opt.label}
                  href={groupsHref(type, opt.mine)}
                  aria-current={active ? 'page' : undefined}
                  scroll={false}
                  className={[
                    'inline-flex min-h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    active
                      ? 'bg-brand-600 text-white dark:bg-brand-200 dark:text-slate-900'
                      : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                  ].join(' ')}
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <div className="mt-10 mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{heading}</h2>
          {!needsSignIn ? (
            <span className="text-[15px] text-slate-600 dark:text-slate-300">
              {groups.length === 1 ? '1 group' : `${groups.length} groups`}
            </span>
          ) : null}
        </div>

        {needsSignIn ? (
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 pt-6 dark:border-slate-700">
            <p className="text-lg text-slate-600 dark:text-slate-300">Sign in to see the groups you&apos;ve joined.</p>
            <SignInButton mode="modal">
              <button className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 font-semibold text-white hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-200 dark:text-slate-900 dark:hover:bg-brand-100">
                Sign in
              </button>
            </SignInButton>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-slate-200 pt-6 dark:border-slate-700">
            <p className="text-lg text-slate-600 dark:text-slate-300">
              {mineSelected ? "You haven't joined any groups here yet." : 'No groups of this kind yet. Propose one with the button above.'}
            </p>
            {type || mineSelected ? (
              <Link href="/groups" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
                Browse all groups
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => (
              <GroupCard
                key={g.id}
                id={g.id}
                title={g.title}
                description={g.description}
                location={g.location}
                type={g.type}
                imageUrl={g.image_url}
                icon={g.icon}
                isMember={memberIds.has(g.id)}
                isPrivate={g.is_private}
                isOwner={ownedIds.has(g.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
