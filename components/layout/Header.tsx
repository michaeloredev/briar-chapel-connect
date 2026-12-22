'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs';
import RoleGate from '@/components/auth/RoleGate';
import ThemeToggle from '@/components/theme/ThemeToggle';
import LogoMark from '@/components/layout/LogoMark';
import PostMenu from '@/components/layout/PostMenu';

const NAV_LINKS = [
  { href: '/events', label: 'Events' },
  { href: '/groups', label: 'Groups' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/services', label: 'Services' },
] as const;

function navLinkClass(active: boolean) {
  // The current section is marked by an underline as well as color, so it
  // doesn't rely on color alone.
  return active
    ? 'font-semibold text-brand-600 underline decoration-2 underline-offset-8 dark:text-brand-300'
    : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors';
}

function mobileLinkClass(active: boolean) {
  return `block rounded-lg px-3 py-3 text-base ${
    active
      ? 'bg-brand-50 text-brand-700 font-medium dark:bg-slate-800 dark:text-brand-300'
      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
  }`;
}

export function Header() {
  const pathname = usePathname() ?? '';
  // The phone menu. Every link in it closes it, so it never lingers over the
  // page it just opened.
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="border-b border-slate-200 dark:border-slate-700 bg-surface/50 dark:bg-slate-900/50 backdrop-blur-sm">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          {/* Not a heading: each page has its own h1. */}
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            <LogoMark className="h-8 w-8 shrink-0" />
            <span className="truncate font-display text-lg font-bold sm:text-xl tracking-tight text-slate-900 dark:text-white">Briar Chapel Connect</span>
          </Link>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex gap-6">
              {/* News leads the nav. It is members-only, so signed-out visitors don't see the link. */}
              <SignedIn>
                <Link href="/news" className={navLinkClass(isActive('/news'))}>
                  News
                </Link>
              </SignedIn>
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={navLinkClass(isActive(link.href))}>
                  {link.label}
                </Link>
              ))}
              <RoleGate minimum="superadmin">
                <Link href="/members" className={navLinkClass(isActive('/members'))}>
                  Members
                </Link>
              </RoleGate>
            </div>
            <div className="flex gap-3 items-center">
              {/* On phones the toggle moves into the menu, to leave room for Post. */}
              <div className="hidden md:block">
                <ThemeToggle />
              </div>
              <SignedOut>
                <SignInButton mode="modal">
                  <button className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-200 dark:text-slate-900 dark:hover:bg-brand-100">
                    Sign in
                  </button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <PostMenu />
                <UserButton />
              </SignedIn>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {menuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen ? (
          <div id="mobile-menu" className="md:hidden mt-3 flex flex-col gap-1 border-t border-slate-200 pt-3 dark:border-slate-700">
            <Link href="/" onClick={closeMenu} className={mobileLinkClass(pathname === '/')}>
              Home
            </Link>
            <SignedIn>
              <Link href="/news" onClick={closeMenu} className={mobileLinkClass(isActive('/news'))}>
                News
              </Link>
            </SignedIn>
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={closeMenu} className={mobileLinkClass(isActive(link.href))}>
                {link.label}
              </Link>
            ))}
            <RoleGate minimum="superadmin">
              <Link href="/members" onClick={closeMenu} className={mobileLinkClass(isActive('/members'))}>
                Members
              </Link>
            </RoleGate>
            <div className="mt-2 flex items-center justify-between border-t border-slate-200 px-3 pt-3 text-slate-700 dark:border-slate-700 dark:text-slate-200">
              Theme
              <ThemeToggle />
            </div>
          </div>
        ) : null}
      </nav>
    </header>
  );
}
