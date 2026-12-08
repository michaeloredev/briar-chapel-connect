'use client';

import * as React from 'react';
import { TriangleAlert } from 'lucide-react';
import ErrorState, { ErrorStateButton, ErrorStateLink } from '@/components/common/ErrorState';

/**
 * Catches an error thrown while rendering any page, inside the root layout,
 * so the header and footer stay. Errors in the layout itself fall through to
 * global-error.tsx.
 */
export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      icon={TriangleAlert}
      title="Something went wrong"
      message={
        <>
          <p>This page hit a problem while loading. Trying again often fixes it.</p>
          {error.digest ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              If it keeps happening, mention code{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {error.digest}
              </code>{' '}
              when you contact support.
            </p>
          ) : null}
        </>
      }
    >
      <ErrorStateButton onClick={reset}>Try again</ErrorStateButton>
      <ErrorStateLink href="/">Go to the home page</ErrorStateLink>
      <ErrorStateLink href="/support">Contact support</ErrorStateLink>
    </ErrorState>
  );
}
