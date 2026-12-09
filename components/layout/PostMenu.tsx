'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Newspaper, Plus, Tag } from 'lucide-react';
import RoleGate from '@/components/auth/RoleGate';

/**
 * The header's Post button: one place to start anything new. Each item opens
 * its page with the form already open (`?new=1`), so the forms themselves stay
 * where they are. Adding an event is admin-only, like the button on /events;
 * the server checks that again when the event is saved.
 */
export default function PostMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const item =
    'flex min-h-11 items-center gap-3 rounded-lg px-3 text-slate-800 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-100 dark:hover:bg-slate-700';

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="post-menu"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:bg-brand-200 dark:text-slate-900 dark:hover:bg-brand-100 dark:focus-visible:ring-offset-slate-900"
      >
        <Plus className="h-4 w-4" strokeWidth={2.75} aria-hidden />
        Post
      </button>
      {open ? (
        <div
          id="post-menu"
          className="absolute right-0 z-40 mt-2 flex w-60 flex-col gap-0.5 rounded-xl border border-slate-200 bg-surface p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800"
        >
          <Link href="/marketplace?new=1" onClick={close} className={item}>
            <Tag className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden />
            Sell or give away
          </Link>
          <Link href="/news?new=1" onClick={close} className={item}>
            <Newspaper className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden />
            Share news
          </Link>
          <RoleGate minimum="admin">
            <Link href="/events?new=1" onClick={close} className={item}>
              <CalendarPlus className="h-4 w-4 text-purple-600 dark:text-purple-400" aria-hidden />
              Add an event
            </Link>
          </RoleGate>
        </div>
      ) : null}
    </div>
  );
}
