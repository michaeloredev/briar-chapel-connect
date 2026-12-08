import { NextResponse } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhook(.*)',
  '/services(.*)',
  '/marketplace(.*)',
  '/events(.*)',
  '/groups(.*)',
  // Support stays reachable signed out: a neighbor who can't sign in is
  // exactly who needs it.
  '/support',
  '/api/support',
  // Legal pages: Google's sign-in screen links to them, and they must be
  // readable before anyone has an account.
  '/privacy',
  '/terms',
  // Scheduled jobs: no signed-in user, so each checks CRON_SECRET itself.
  '/api/cron/(.*)',
]);

export default clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;

  // Allow unauthenticated reads on certain API routes
  if (request.method === 'GET' && (pathname === '/api/comments' || pathname === '/api/me/role')) {
    return;
  }
  if (!isPublicRoute(request)) {
    // auth.protect() rewrites to a 404 for signed-out visitors, which is wrong
    // in both directions: a page request lands on a dead end with no way to
    // sign in, and an API call gets an HTML error page where its caller is
    // parsing JSON. Handle each explicitly instead.
    if (pathname.startsWith('/api/')) {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return;
    }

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

