import type { Metadata } from 'next';
import { MapPinOff } from 'lucide-react';
import ErrorState, { ErrorStateLink } from '@/components/common/ErrorState';

export const metadata: Metadata = {
  title: 'Page not found • Briar Chapel Connect',
};

/** Shown for any unknown address, and wherever a page calls notFound(). */
export default function NotFound() {
  return (
    <ErrorState
      icon={MapPinOff}
      eyebrow="404"
      title="We couldn't find that page"
      message={
        <p>
          The link may be mistyped, or what was here has been removed. Marketplace listings, for
          example, come down after a few weeks.
        </p>
      }
    >
      <ErrorStateLink href="/" variant="primary">
        Go to the home page
      </ErrorStateLink>
      <ErrorStateLink href="/support">Report a broken link</ErrorStateLink>
    </ErrorState>
  );
}
