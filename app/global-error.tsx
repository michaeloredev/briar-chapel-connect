'use client';

import * as React from 'react';
import { TriangleAlert } from 'lucide-react';
import './globals.css';
import ErrorState, { ErrorStateButton, ErrorStateLink } from '@/components/common/ErrorState';
import { NO_FLASH_THEME_SCRIPT } from '@/components/theme/no-flash-theme-script';

/**
 * Last resort: replaces the root layout when the layout itself fails, so
 * there is no header, footer, Clerk or theme provider here -- only plain
 * markup, the global styles and the stored light/dark choice.
 */
export default function GlobalError({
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Something went wrong • Briar Chapel Connect</title>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <ErrorState
          icon={TriangleAlert}
          eyebrow="Briar Chapel Connect"
          title="The site hit a problem"
          message={
            <>
              <p>Something went wrong on our end. Please try again in a moment.</p>
              {error.digest ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Reference code: {error.digest}</p>
              ) : null}
            </>
          }
        >
          <ErrorStateButton onClick={reset}>Try again</ErrorStateButton>
          <ErrorStateLink href="/">Go to the home page</ErrorStateLink>
        </ErrorState>
      </body>
    </html>
  );
}
