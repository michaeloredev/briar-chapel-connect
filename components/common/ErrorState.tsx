import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

export interface ErrorStateProps {
  icon: LucideIcon;
  /** Small label above the title, e.g. "404". */
  eyebrow?: string;
  title: string;
  message: React.ReactNode;
  /** Buttons and links under the message. */
  children?: React.ReactNode;
}

/**
 * The body of the not-found and error pages. Kept free of hooks and context
 * so the global error page, which renders without the root layout and its
 * providers, can use it too.
 */
export default function ErrorState({ icon: Icon, eyebrow, title, message, children }: ErrorStateProps) {
  return (
    <div className="flex flex-1 items-center justify-center bg-linear-to-b from-page-top to-page-bottom px-4 py-20 dark:from-page-top-dark dark:to-page-bottom-dark">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
          <Icon className="h-7 w-7" aria-hidden />
        </div>
        {eyebrow ? (
          <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">{eyebrow}</p>
        ) : null}
        <h1 className={`${eyebrow ? 'mt-2' : 'mt-6'} text-3xl font-bold tracking-tight text-slate-900 dark:text-white`}>
          {title}
        </h1>
        <div className="mt-3 text-slate-600 dark:text-slate-300">{message}</div>
        {children ? <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div> : null}
      </div>
    </div>
  );
}

const primary =
  'inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 text-sm font-semibold text-white dark:bg-brand-200 dark:text-slate-900 transition-colors hover:bg-brand-700 dark:hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900';
const secondary =
  'inline-flex min-h-11 items-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800';

export function ErrorStateLink({
  href,
  children,
  variant = 'secondary',
}: {
  href: string;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <Link href={href} className={variant === 'primary' ? primary : secondary}>
      {children}
    </Link>
  );
}

export function ErrorStateButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} className={primary}>
      {children}
    </button>
  );
}
