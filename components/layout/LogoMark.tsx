/**
 * The site's mark: a trail winding up through a circle. Decorative, since it
 * always sits beside the site's name.
 */
export default function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
      <circle cx="15" cy="15" r="14" className="fill-slate-900 dark:fill-brand-200" />
      <path
        d="M8 21c3-1 4-4 7-5s5-1 7-6"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-brand-300 dark:stroke-slate-900"
      />
      <circle cx="22" cy="10" r="2" className="fill-brand-300 dark:fill-slate-900" />
    </svg>
  );
}
