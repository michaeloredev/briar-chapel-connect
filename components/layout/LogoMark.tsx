/**
 * The site's mark: "BCC" in Rubik inside a circle. Decorative, since it
 * always sits beside the site's name.
 */
export default function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
      <circle cx="15" cy="15" r="15" className="fill-slate-900 dark:fill-brand-200" />
      <text
        x="15"
        y="15"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="11.75"
        fontWeight="700"
        letterSpacing="-0.5"
        className="fill-brand-100 font-display dark:fill-slate-900"
      >
        BCC
      </text>
    </svg>
  );
}
