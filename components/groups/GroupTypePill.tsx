import { GROUP_TYPES } from '@/lib/data/group-types';

export type GroupTypePillProps = {
  type: string;
  /** Extra classes, e.g. padding for a larger header. */
  className?: string;
};

/**
 * A group's type as a pill: a tint of the type's color with darker text in it
 * (lighter in dark mode), the same recipe as the event and news category chips.
 */
export default function GroupTypePill({ type, className = 'px-2' }: GroupTypePillProps) {
  const meta = GROUP_TYPES.find((t) => t.value === type);
  return (
    <span
      className={[
        'rounded-full py-0.5 text-xs font-medium',
        meta?.chip ?? 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
        className,
      ].join(' ')}
    >
      {meta?.label ?? type}
    </span>
  );
}
