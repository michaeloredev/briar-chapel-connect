'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, Clock, Globe, Mail, Phone, X } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { errorMessage, responseError } from '@/lib/utils/errors';

export type PendingProvider = {
  id: string;
  name: string;
  summary: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  recommendedBy: string;
  recommendedAt: string;
};

async function review(id: string, decision: 'approve' | 'reject') {
  const res = await fetch('/api/providers/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, decision }),
  });
  if (!res.ok) throw new Error(await responseError(res, `Could not ${decision} the recommendation.`));
}

function PendingCard({ p }: { p: PendingProvider }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [confirmingReject, setConfirmingReject] = React.useState(false);

  async function approve() {
    setBusy(true);
    setError(null);
    try {
      await review(p.id, 'approve');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, 'Could not approve the recommendation.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-xl border border-amber-300 bg-surface p-4 dark:border-amber-700/60 dark:bg-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
          {p.summary ? <p className="text-sm text-slate-700 dark:text-slate-300">{p.summary}</p> : null}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Recommended by {p.recommendedBy} on {new Date(p.recommendedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={approve}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white dark:bg-brand-200 dark:text-slate-900 hover:bg-brand-700 dark:hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
          >
            <Check className="h-4 w-4" aria-hidden />
            {busy ? 'Approving…' : 'Approve'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmingReject(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-1.5 text-sm font-semibold text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:border-red-800 dark:hover:bg-red-900/30 dark:hover:text-red-300"
          >
            <X className="h-4 w-4" aria-hidden />
            Reject
          </button>
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-700 dark:text-slate-300">
        {p.website ? (
          <li className="inline-flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-slate-400" aria-hidden />
            <a href={p.website} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline dark:text-brand-300">
              {p.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          </li>
        ) : null}
        {p.phone ? (
          <li className="inline-flex items-center gap-1.5">
            <Phone className="h-4 w-4 text-slate-400" aria-hidden />
            {p.phone}
          </li>
        ) : null}
        {p.email ? (
          <li className="inline-flex items-center gap-1.5">
            <Mail className="h-4 w-4 text-slate-400" aria-hidden />
            {p.email}
          </li>
        ) : null}
      </ul>

      {p.note ? (
        <blockquote className="mt-3 border-l-2 border-slate-300 pl-3 text-sm italic text-slate-600 dark:border-slate-600 dark:text-slate-300">
          {p.note}
        </blockquote>
      ) : null}

      {error ? <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p> : null}

      <ConfirmDialog
        open={confirmingReject}
        title={`Reject "${p.name}"?`}
        description="The recommendation is deleted. The neighbor who sent it isn't notified."
        confirmLabel="Reject"
        pendingLabel="Rejecting…"
        onConfirm={async () => {
          await review(p.id, 'reject');
          router.refresh();
        }}
        onClose={() => setConfirmingReject(false)}
      />
    </li>
  );
}

/**
 * Recommendations for this service that are waiting for review. Rendered
 * only for superadmins; the page decides that and loads the rows through
 * the service role.
 */
export default function PendingProviders({ providers }: { providers: PendingProvider[] }) {
  if (providers.length === 0) return null;
  return (
    <section aria-labelledby="pending-providers" className="mb-6">
      <h2 id="pending-providers" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
        <Clock className="h-4 w-4" aria-hidden />
        Waiting for review ({providers.length})
      </h2>
      <ul className="grid gap-3">
        {providers.map((p) => (
          <PendingCard key={p.id} p={p} />
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Approving lists it as shown. You can add a logo or edit details afterward with Edit on its card.
      </p>
    </section>
  );
}
