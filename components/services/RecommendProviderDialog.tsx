'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, ThumbsUp, X } from 'lucide-react';
import { serviceSections } from '@/lib/data/services';
import { errorMessage, responseError } from '@/lib/utils/errors';

export type RecommendProviderDialogProps = {
  /** Whether the visitor is signed in; signed out, the button leads to sign-in. */
  signedIn: boolean;
  /** Preselects the service when recommending from a service page. */
  sectionSlug?: string;
  serviceSlug?: string;
};

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-surface px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const labelClass = 'block text-sm font-medium text-slate-700 dark:text-slate-300';
const buttonClass =
  'inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';

/**
 * "Recommend a provider": any signed-in member suggests a provider, which a
 * superadmin reviews before it appears. Signed out, the button goes to
 * sign-in and comes back here.
 */
export default function RecommendProviderDialog({ signedIn, sectionSlug = '', serviceSlug = '' }: RecommendProviderDialogProps) {
  const pathname = usePathname() ?? '/services';
  const preset = sectionSlug && serviceSlug ? `${sectionSlug}/${serviceSlug}` : '';

  const [open, setOpen] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [service, setService] = React.useState(preset);
  const [name, setName] = React.useState('');
  const [summary, setSummary] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [note, setNote] = React.useState('');

  function reset() {
    setSent(false);
    setError(null);
    setService(preset);
    setName('');
    setSummary('');
    setWebsite('');
    setPhone('');
    setEmail('');
    setNote('');
  }

  function close() {
    if (saving) return;
    setOpen(false);
    reset();
  }

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // close only reads state; re-binding on every keystroke isn't needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, saving]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!website.trim() && !phone.trim() && !email.trim()) {
      setError('Add at least one way to reach them: a website, phone number or email.');
      return;
    }
    const [category, item] = service.split('/');
    setSaving(true);
    try {
      const res = await fetch('/api/providers/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, service: item, name, summary, website, phone, email, note }),
      });
      if (!res.ok) throw new Error(await responseError(res, 'Could not send your recommendation.'));
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, 'Could not send your recommendation.'));
    } finally {
      setSaving(false);
    }
  }

  if (!signedIn) {
    return (
      <Link href={`/sign-in?redirect_url=${encodeURIComponent(pathname)}`} className={buttonClass}>
        <ThumbsUp className="h-4 w-4" aria-hidden />
        Recommend a provider
      </Link>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
        <ThumbsUp className="h-4 w-4" aria-hidden />
        Recommend a provider
      </button>

      {open ? (
        <div role="dialog" aria-modal="true" aria-labelledby="recommend-title" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={close} />
          <div className="relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col rounded-xl border border-slate-200 bg-surface shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
              <h2 id="recommend-title" className="text-lg font-semibold text-slate-900 dark:text-white">
                Recommend a provider
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded-md p-1 text-slate-500 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            {sent ? (
              <div className="flex flex-col items-center gap-3 px-5 py-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" aria-hidden />
                <p className="font-semibold text-slate-900 dark:text-white">Thanks for the recommendation!</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  A site admin will review it, and it will show up here once it&apos;s approved.
                </p>
                <button
                  type="button"
                  onClick={close}
                  className="mt-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white dark:bg-brand-200 dark:text-slate-900 hover:bg-brand-700 dark:hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4 overflow-y-auto px-5 py-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Know someone great? Tell us about them. A site admin reviews every recommendation before it&apos;s listed.
                </p>

                <div>
                  <label htmlFor="rec-service" className={labelClass}>
                    Service <span className="text-red-600 dark:text-red-400" aria-hidden>*</span>
                  </label>
                  <select id="rec-service" required value={service} onChange={(e) => setService(e.target.value)} className={inputClass}>
                    <option value="" disabled>
                      Choose a service
                    </option>
                    {serviceSections.map((section) => (
                      <optgroup key={section.slug} label={section.title}>
                        {section.items.map((item) => (
                          <option key={item.slug} value={`${section.slug}/${item.slug}`}>
                            {item.title}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rec-name" className={labelClass}>
                    Name <span className="text-red-600 dark:text-red-400" aria-hidden>*</span>
                  </label>
                  <input id="rec-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Business or person" />
                </div>

                <div>
                  <label htmlFor="rec-summary" className={labelClass}>
                    What they do <span className="text-red-600 dark:text-red-400" aria-hidden>*</span>
                  </label>
                  <input id="rec-summary" required maxLength={200} value={summary} onChange={(e) => setSummary(e.target.value)} className={inputClass} placeholder="e.g. House cleaning and move-out cleans" />
                </div>

                <fieldset>
                  <legend className={labelClass}>How to reach them <span className="font-normal text-slate-500 dark:text-slate-400">(at least one)</span></legend>
                  <div className="mt-1 grid gap-3 sm:grid-cols-2">
                    <input aria-label="Website" maxLength={200} value={website} onChange={(e) => setWebsite(e.target.value)} className={`${inputClass} sm:col-span-2`} placeholder="Website, e.g. example.com" />
                    <input aria-label="Phone" type="tel" maxLength={200} value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} placeholder="Phone" />
                    <input aria-label="Email" type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="Email" />
                  </div>
                </fieldset>

                <div>
                  <label htmlFor="rec-note" className={labelClass}>
                    Why do you recommend them? <span className="font-normal text-slate-500 dark:text-slate-400">(only admins see this)</span>
                  </label>
                  <textarea id="rec-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} placeholder="What they did for you, how it went…" />
                </div>

                {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button type="button" onClick={close} disabled={saving} className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white dark:bg-brand-200 dark:text-slate-900 hover:bg-brand-700 dark:hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
                  >
                    {saving ? 'Sending…' : 'Send recommendation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
