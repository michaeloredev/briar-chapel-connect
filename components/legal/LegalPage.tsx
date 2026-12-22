import Link from 'next/link';

export interface LegalPageProps {
  title: string;
  /** Shown under the title, e.g. "December 7, 2026". */
  updated: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}

/** Shared frame for the privacy policy and terms: a readable column of prose. */
export default function LegalPage({ title, updated, intro, children }: LegalPageProps) {
  return (
    <div className="flex-1 bg-linear-to-b from-page-top to-page-bottom dark:from-page-top-dark dark:to-page-bottom-dark">
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <header className="mb-10 border-b border-slate-200 pb-8 dark:border-slate-700">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">{title}</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-400">Last updated {updated}</p>
          <div className="mt-5 text-lg leading-relaxed text-slate-800 dark:text-slate-200">{intro}</div>
        </header>
        <div className="space-y-10">
          {children}
        </div>
      </article>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
      <div className="mt-3 space-y-3 text-[17px] leading-relaxed text-slate-800 dark:text-slate-200 [&_li]:mt-1.5 [&_strong]:font-semibold [&_strong]:text-slate-900 dark:[&_strong]:text-white [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </section>
  );
}

/** In-text link styled for prose. */
export function LegalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800 dark:text-brand-300 dark:hover:text-brand-200">
      {children}
    </Link>
  );
}
