import { NextResponse } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Pages are public unless listed here. Every other page either shows public
// content or does its own check, so a signed-out visitor on a mistyped URL
// gets the 404 page rather than a sign-in screen for a page that does not
// exist. A new members-only section must be added here AND check auth on the
// server itself (as app/news/page.tsx and app/members/layout.tsx do).
const isMembersOnlyPage = createRouteMatcher(['/news(.*)', '/members(.*)']);

// API routes are the reverse: signed-in only unless listed here.
const isPublicApi = createRouteMatcher([
  '/api/webhook(.*)',
  // Support stays reachable signed out: a neighbor who can't sign in is
  // exactly who needs it.
  '/api/support',
  // Scheduled jobs: no signed-in user, so each checks CRON_SECRET itself.
  '/api/cron/(.*)',
]);

export default clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith('/api/') || pathname.startsWith('/trpc/')) {
    // Allow unauthenticated reads on certain API routes
    if (request.method === 'GET' && (pathname === '/api/comments' || pathname === '/api/me/role')) {
      return;
    }
    if (isPublicApi(request)) return;
    // auth.protect() would rewrite to an HTML 404, but the caller is parsing
    // JSON, so answer with a JSON 401 instead.
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return;
  }

  if (isMembersOnlyPage(request)) {
    // protect() redirects to unauthenticatedUrl as given, so carry the page
    // they asked for in redirect_url; <SignIn> sends them back there after.
    const signInUrl = new URL('/sign-in', request.url);
    signInUrl.searchParams.set('redirect_url', request.url);
    await auth.protect({ unauthenticatedUrl: signInUrl.toString() });
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};

