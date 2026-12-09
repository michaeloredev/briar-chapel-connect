'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { errorMessage } from '@/lib/utils/errors';

export default function JoinGroupButton({ groupId, isMember = false, className = '' }: { groupId: string; isMember?: boolean; className?: string }) {
  const router = useRouter();
  const [joining, setJoining] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  return (
    <div className={className}>
      {error ? <p className="text-xs text-red-600 dark:text-red-400 mb-1">{error}</p> : null}
      <button
        type="button"
        onClick={async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (joining) return;
          try {
            setJoining(true);
            setError(null);
            const res = isMember
              ? await fetch(`/api/group-members?group_id=${encodeURIComponent(groupId)}`, { method: 'DELETE' })
              : await fetch('/api/group-members', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ group_id: groupId }),
                });
            if (!res.ok) {
              const msg = await res.text();
              throw new Error(msg || (isMember ? 'Failed to leave group' : 'Failed to join group'));
            }
            router.refresh();
          } catch (err) {
            const msg = errorMessage(err, '');
            if (msg.toLowerCase().includes('unauthorized')) {
              setError('Please sign in to join.');
            } else {
              setError(isMember ? 'Could not leave group.' : 'Could not join group.');
            }
          } finally {
            setJoining(false);
          }
        }}
        className={[
          'inline-flex items-center rounded-full px-4 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 disabled:opacity-60',
          isMember
            ? 'border border-slate-300 text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus:ring-red-500 dark:border-slate-600 dark:text-slate-200 dark:hover:border-red-800 dark:hover:bg-red-900/30 dark:hover:text-red-300'
            : 'bg-brand-600 text-white dark:bg-brand-200 dark:text-slate-900 hover:bg-brand-700 dark:hover:bg-brand-100 focus:ring-brand-500',
        ].join(' ')}
        disabled={joining}
      >
        {joining ? (isMember ? 'Leaving…' : 'Joining…') : isMember ? 'Leave group' : 'Join group'}
      </button>
    </div>
  );
}


