import { Clock, ImageIcon } from 'lucide-react';
import { formatPostTime } from '@/lib/utils/date';

type Props = {
  title: string;
  price: number;
  condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  location: string;
  createdAt: string;
  imageUrl?: string;
  /** "Ends tomorrow" and the like, in a listing's last days. */
  endsLabel?: string | null;
};

const CONDITION_LABELS: Record<Props['condition'], string> = {
  new: 'New',
  like_new: 'Like new',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

/**
 * A listing in the grid. The photo leads (or a pale tile when there is none),
 * with the price on it as a tag and, in a listing's last days, when it ends;
 * then the title, and condition, place and age. The caller wraps it in the link.
 */
export default function MarketplaceItemCard({ title, price, condition, location, createdAt, imageUrl, endsLabel }: Props) {
  const free = !(price > 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="aspect-square w-full rounded-2xl object-cover transition-[filter] group-hover:brightness-95"
            width={512}
            height={512}
            loading="lazy"
          />
        ) : (
          <span className="flex aspect-square w-full items-center justify-center rounded-2xl bg-brand-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <ImageIcon className="h-10 w-10" aria-hidden />
            <span className="sr-only">No photo</span>
          </span>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-white px-3.5 py-1 font-display text-xl font-bold text-brand-700 shadow-sm">
          {free ? 'Free' : `$${price.toFixed(0)}`}
        </span>
        {endsLabel ? (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[13px] font-semibold text-rose-800 shadow-sm dark:bg-rose-900 dark:text-rose-100">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {endsLabel}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5">
        <h3 className="line-clamp-2 text-[17px] leading-snug font-semibold text-slate-900 group-hover:underline dark:text-white">{title}</h3>
        <div className="flex flex-wrap gap-x-3 text-sm text-slate-600 dark:text-slate-300">
          <span>{CONDITION_LABELS[condition] ?? condition}</span>
          {location ? <span className="truncate">{location}</span> : null}
          <span>{formatPostTime(createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
