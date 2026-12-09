import { ImageIcon } from 'lucide-react';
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
 * A listing in the grid: the photo (or a pale tile when there is none), then
 * title and price, then condition, place and age. No box: the photo gives the
 * card its shape. The caller wraps it in the link.
 */
export default function MarketplaceItemCard({ title, price, condition, location, createdAt, imageUrl, endsLabel }: Props) {
  return (
    <div className="flex flex-col gap-2.5">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="aspect-square w-full rounded-2xl object-cover"
          width={512}
          height={512}
          loading="lazy"
        />
      ) : (
        <span className="flex aspect-square w-full items-center justify-center rounded-2xl bg-brand-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <ImageIcon className="h-8 w-8" aria-hidden />
          <span className="sr-only">No photo</span>
        </span>
      )}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="line-clamp-1 text-[17px] text-slate-900 group-hover:underline dark:text-white">{title}</h3>
          <span
            className={`shrink-0 text-[17px] font-bold ${price > 0 ? 'text-slate-900 dark:text-white' : 'text-teal-700 dark:text-teal-300'}`}
          >
            {price > 0 ? `$${price.toFixed(0)}` : 'Free'}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-3 text-sm text-slate-600 dark:text-slate-300">
          <span>{CONDITION_LABELS[condition] ?? condition}</span>
          {location ? <span className="truncate">{location}</span> : null}
          <span>{formatPostTime(createdAt)}</span>
        </div>
        {endsLabel ? <span className="text-sm font-semibold text-rose-700 dark:text-rose-300">{endsLabel}</span> : null}
      </div>
    </div>
  );
}
