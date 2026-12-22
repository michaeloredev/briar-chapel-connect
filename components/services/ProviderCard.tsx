'use client';
import React from 'react';
import StarRating from '@/components/ui/StarRating';
import TagPill from '@/components/ui/TagPill';
import { Trash2, X, ChevronDown, Pencil } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/supabase/types';
import StarRatingInput from '@/components/ui/StarRatingInput';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useRouter } from 'next/navigation';
import { SignInButton, useAuth } from '@clerk/nextjs';
import { errorMessage } from '@/lib/utils/errors';
import { useRole } from '@/components/auth/RoleProvider';

/** Routes answer with `{ error }` JSON; surface that rather than the raw body. */
async function readFailedResponse(res: Response, fallback: string): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return fallback;
    try {
      const parsed = JSON.parse(text) as { error?: string };
      return parsed?.error || fallback;
    } catch {
      return text;
    }
  } catch {
    return fallback;
  }
}

/** "maidpro.com" for "https://www.maidpro.com/chapelhill": enough to recognize, short enough to fit. */
function websiteHost(website: string): string {
  try {
    return new URL(website.startsWith('http') ? website : `https://${website}`).hostname.replace(/^www\./, '');
  } catch {
    return website;
  }
}

export type ProviderCardProps = {
  id: string;
  name: string;
  summary?: string;
  details?: string;
  rating: number;
  reviewCount?: number;
  tags?: string[];
  className?: string;
  deletable?: boolean;
  /** Superadmin: show edit control */
  canManage?: boolean;
  onEdit?: () => void;
  onDeleted?: () => void;
  imageUrl?: string;
  website?: string;
  phone?: string;
};

export function ProviderCard({
  id,
  name,
  summary,
  details,
  rating,
  reviewCount,
  tags,
  className = '',
  deletable = true,
  canManage = false,
  onEdit,
  onDeleted,
  imageUrl,
  website,
  phone,
}: ProviderCardProps) {
  const router = useRouter();
  const { isSignedIn, isLoaded, userId: viewerId } = useAuth();
  // Admins moderate every review; anyone else only their own. This only
  // shows the button -- DELETE /api/service-reviews enforces the same rule.
  const { hasRole: viewerHasRole } = useRole();
  const isReviewModerator = viewerHasRole('admin');
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [loadingRecord, setLoadingRecord] = React.useState(false);
  const [recordError, setRecordError] = React.useState<string | null>(null);
  type ServiceDetails = Pick<
    Database['public']['Tables']['services']['Row'],
    'id' | 'title' | 'summary' | 'details' | 'website' | 'location' | 'status' | 'image_url' | 'contact_email' | 'contact_phone'
  >;
  const [record, setRecord] = React.useState<ServiceDetails | null>(null);
  const [showReviewForm, setShowReviewForm] = React.useState(false);
  const [reviewRating, setReviewRating] = React.useState<number>(0);
  const [reviewText, setReviewText] = React.useState<string>('');
  const [submittingReview, setSubmittingReview] = React.useState(false);
  const [reviewError, setReviewError] = React.useState<string | null>(null);
  const [displayRating, setDisplayRating] = React.useState<number>(rating);
  const [displayReviewCount, setDisplayReviewCount] = React.useState<number>(reviewCount ?? 0);
  type ReviewRow = Pick<
    Database['public']['Tables']['service_reviews']['Row'],
    'id' | 'created_at' | 'rating' | 'comment' | 'user_id' | 'author_name'
  >;
  const [reviews, setReviews] = React.useState<ReviewRow[] | null>(null);
  const [loadingReviews, setLoadingReviews] = React.useState(false);
  const [reviewsError, setReviewsError] = React.useState<string | null>(null);
  const [reviewsExpanded, setReviewsExpanded] = React.useState(false);
  const [reviewToDelete, setReviewToDelete] = React.useState<ReviewRow | null>(null);

  React.useEffect(() => {
    setDisplayRating(rating);
    setDisplayReviewCount(reviewCount ?? 0);
  }, [rating, reviewCount]);

  async function handleDelete() {
    const res = await fetch(`/api/providers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error(await readFailedResponse(res, 'Failed to delete provider'));
    if (onDeleted) {
      onDeleted();
    } else {
      window.location.reload();
    }
  }

  async function deleteReview(review: ReviewRow) {
    const res = await fetch(`/api/service-reviews?id=${encodeURIComponent(review.id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error(await readFailedResponse(res, 'Failed to delete review'));
    setReviews((prev) => (prev === null ? null : prev.filter((r) => r.id !== review.id)));
    // The card's average and count come from the server render.
    router.refresh();
  }

  async function openDetails() {
    setOpen(true);
    if (record) return;
    try {
      setLoadingRecord(true);
      setRecordError(null);
      const { data, error } = await supabase
        .from('services')
        .select('id, title, summary, details, website, location, status, image_url, contact_email, contact_phone')
        .eq('id', id)
        .eq('status', 'active')
        .single();
      if (error) {
        throw new Error(error.message || 'Failed to load details');
      }
      setRecord(data);
    } catch (e) {
      setRecordError(errorMessage(e, 'Failed to load details'));
    } finally {
      setLoadingRecord(false);
    }
  }

  async function loadReviews() {
    if (loadingReviews || reviews !== null) return;
    try {
      setLoadingReviews(true);
      setReviewsError(null);
      const { data, error } = await supabase
        .from('service_reviews')
        .select('id, created_at, rating, comment, user_id, author_name')
        .eq('service_id', id)
        .order('created_at', { ascending: false });
      if (error) {
        throw new Error(error.message || 'Failed to load reviews');
      }
      setReviews(data as ReviewRow[]);
    } catch (e) {
      setReviewsError(errorMessage(e, 'Failed to load reviews'));
    } finally {
      setLoadingReviews(false);
    }
  }

  const showAdminColumns = Boolean(canManage && onEdit);

  // No logo, no logo column: the text starts at the card's edge instead of
  // beside an empty box, the same as the member view.
  const logoBlock = imageUrl ? (
    <img
      src={imageUrl}
      alt={`${name} logo`}
      className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover dark:border-slate-700 dark:bg-slate-800"
      width={80}
      height={80}
    />
  ) : null;

  const titleSummaryRating = (
    <>
      <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">{name}</h3>
      {summary || details ? (
        <p className="mt-1 max-w-prose text-[15px] text-slate-700 dark:text-slate-300">{summary ?? details}</p>
      ) : null}
      <div className="mt-2 flex items-center gap-2">
        {displayReviewCount ? (
          <>
            <StarRating value={displayRating} size="sm" showValue />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {displayReviewCount === 1 ? '1 review' : `${displayReviewCount} reviews`}
            </span>
          </>
        ) : (
          <span className="text-sm text-slate-600 dark:text-slate-400">No reviews yet</span>
        )}
      </div>
    </>
  );

  const tagsBlock =
    tags && tags.length > 0 ? (
      <div className="mt-2 flex flex-wrap gap-2">
        {tags.map((t) => (
          <TagPill key={t} label={t} />
        ))}
      </div>
    ) : null;

  const websitePhoneBlock =
    website || phone ? (
      <div
        className="flex min-w-0 flex-col gap-1 text-[15px] text-slate-700 md:items-end dark:text-slate-300"
        onClick={(e) => e.stopPropagation()}
      >
        {website ? (
          <a
            href={website.startsWith('http') ? website : `https://${website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand-600 hover:underline dark:text-brand-300"
            title={website}
          >
            {websiteHost(website)}
          </a>
        ) : null}
        {phone ? (
          <span className="w-full text-start tabular-nums md:text-end" title="Phone">
            {phone}
          </span>
        ) : null}
      </div>
    ) : null;

  return (
    <>
    <div
      className={`cursor-pointer rounded-2xl border border-slate-200 bg-surface p-5 transition-colors hover:border-brand-300 sm:p-6 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500 ${className}`}
      role="button"
      onClick={openDetails}
    >
      {showAdminColumns ? (
        <div
          className={`grid grid-cols-1 gap-4 md:items-start md:gap-x-4 md:gap-y-0 ${
            logoBlock
              ? 'md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto]'
              : 'md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'
          }`}
        >
          {logoBlock ? <div className="flex md:block">{logoBlock}</div> : null}
          <div className="min-w-0">
            {titleSummaryRating}
            {tagsBlock}
          </div>
          <div className="flex min-w-0 flex-col items-start md:items-end">{websitePhoneBlock}</div>
          <div className="flex flex-col items-start gap-1 md:items-end" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.();
              }}
              className="p-2 rounded-md text-slate-500 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 focus:outline-none focus:ring-2 focus:ring-brand-500"
              title="Edit provider"
              aria-label="Edit provider"
            >
              <Pencil className="h-5 w-5" aria-hidden />
            </button>
            {deletable ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmingDelete(true);
                }}
                className="p-2 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                title="Delete"
                aria-label="Delete"
              >
                <Trash2 className="h-5 w-5" aria-hidden />
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`${name} logo`}
                className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover dark:border-slate-700 dark:bg-slate-800"
                width={56}
                height={56}
              />
            ) : null}
            <div>
              {titleSummaryRating}
              {tagsBlock}
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:max-w-[min(100%,24rem)] sm:justify-end">
            {websitePhoneBlock}
          </div>
          {deletable ? (
            <div className="shrink-0 sm:ml-2" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmingDelete(true);
                }}
                className="p-2 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                title="Delete"
                aria-label="Delete"
              >
                <Trash2 className="h-5 w-5" aria-hidden />
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
    {open ? (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={() => setOpen(false)}
      >
        <div className="absolute inset-0 bg-black/50" />
        <div
          className="relative z-10 w-full max-w-2xl rounded-xl bg-surface dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-6 max-h-[80vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-4">
              {record?.image_url || imageUrl ? (
              <img
                  src={record?.image_url ?? imageUrl!}
                alt={`${name} logo`}
                className="w-16 h-16 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                width={64}
                height={64}
              />
            ) : null}
            <div className="flex-1">
              <div className="flex items-start justify-between">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{record?.title ?? name}</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="font-bold rounded-md text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" aria-hidden />
                </button>
              </div>
            <div className="mt-2">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                    {(record?.details ?? record?.summary ?? details ?? summary) || 'No description provided.'}
              </p>
            </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Website: </span>
                    {record?.website ? (
                    <a
                        href={record.website.startsWith('http') ? record.website : `https://${record.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-600 hover:underline dark:text-brand-300"
                    >
                        {record.website}
                    </a>
                  ) : (
                    '—'
                  )}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Email: </span>
                    {record?.contact_email || '—'}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Phone: </span>
                    {record?.contact_phone || '—'}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Location: </span>
                    {record?.location || 'Briar Chapel'}
                </div>               
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  aria-expanded={reviewsExpanded}
                  onClick={async () => {
                    const next = !reviewsExpanded;
                    setReviewsExpanded(next);
                    if (next && reviews === null && !loadingReviews) {
                      await loadReviews();
                    }
                  }}
                  className="w-full flex items-center justify-between rounded-md border border-slate-200 dark:border-slate-700 px-3 py-2 text-left hover:bg-surface-muted dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Reviews</span>
                  <ChevronDown
                    className={['w-4 h-4 transition-transform', reviewsExpanded ? 'rotate-180' : 'rotate-0'].join(' ')}
                    aria-hidden
                  />
                </button>
                {reviewsExpanded ? (
                  <>
                    {loadingReviews ? (
                      <p className="mt-2 text-xs text-slate-500">Loading reviews…</p>
                    ) : reviewsError ? (
                      <p className="mt-2 text-xs text-red-600 dark:text-red-400">{reviewsError}</p>
                    ) : (
                      (() => {
                        const comments = (reviews ?? []).filter((r) => (r.comment || '').trim().length > 0);
                        return comments.length > 0 ? (
                          <ul className="mt-3 space-y-3">
                            {comments.map((r) => (
                              <li key={r.id} className="rounded-md border border-slate-200 dark:border-slate-700 p-3">
                                <div className="flex items-center justify-between">
                                  <StarRating value={r.rating} size="sm" />
                                  <div className="flex items-center gap-2">
                                    <span className="text-[12px] text-slate-600 dark:text-slate-300">{r.author_name || 'Anonymous'}</span>
                                    <span className="text-[11px] text-slate-500">{new Date(r.created_at).toLocaleDateString()}</span>
                                    {isReviewModerator || (viewerId && r.user_id === viewerId) ? (
                                      <button
                                        type="button"
                                        onClick={() => setReviewToDelete(r)}
                                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                        title="Delete review"
                                        aria-label="Delete review"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                      </button>
                                    ) : null}
                                  </div>
                                </div>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                                  {r.comment}
                                </p>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">No comments yet.</p>
                        );
                      })()
                    )}
                  </>
                ) : null}
              </div>
              {!showReviewForm ? (
                <div className="mt-6 flex justify-end">
                  {/* Service pages are public, but posting a review requires a
                      signed-in user. Offering "Rate" to everyone meant a
                      signed-out visitor filled in stars and got a 401 back. */}
                  {isLoaded && !isSignedIn ? (
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="px-4 py-2 rounded-md border border-slate-200 text-slate-700 hover:bg-surface-muted dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        Sign in to rate
                      </button>
                    </SignInButton>
                  ) : (
                    <button
                      type="button"
                      disabled={!isLoaded}
                      onClick={() => {
                        setShowReviewForm(true);
                      }}
                      className="px-4 py-2 rounded-md border border-slate-200 text-slate-700 hover:bg-surface-muted disabled:opacity-50 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      Rate
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-6 border-t border-slate-200 dark:border-slate-700 pt-4">
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">Your Review</h3>
                  <div className="mt-3">
                    <StarRatingInput
                      value={reviewRating}
                      onChange={setReviewRating}
                      size="lg"
                      aria-label="Your rating"
                    />
                    <p className="mt-1 text-xs text-slate-500">Select a rating from 1 to 5 stars.</p>
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Comment (optional)</label>
                    <textarea
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-surface dark:bg-slate-900 p-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      placeholder="Share a few words about your experience…"
                    />
                  </div>
                  {reviewError ? (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">{reviewError}</p>
                  ) : null}
                  <div className="mt-4 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowReviewForm(false);
                        setReviewError(null);
                      }}
                      className="px-4 py-2 rounded-md border border-slate-200 text-slate-700 hover:bg-surface-muted dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!reviewRating || reviewRating < 1 || reviewRating > 5) {
                          setReviewError('Please select a rating between 1 and 5.');
                          return;
                        }
                        setReviewError(null);
                        try {
                          setSubmittingReview(true);
                          const res = await fetch('/api/service-reviews', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              service_id: id,
                              rating: reviewRating,
                              comment: reviewText.trim() || undefined,
                            }),
                          });
                          if (!res.ok) {
                            throw new Error(await readFailedResponse(res, 'Failed to submit review'));
                          }
                          const saved = (await res.json()) as ReviewRow;
                          // Merge into list if already loaded (one row per user after upsert)
                          setReviews((prev) => {
                            if (prev === null) return null;
                            const without = prev.filter((r) => r.user_id !== saved.user_id);
                            return [saved, ...without];
                          });
                          if ((saved.comment || '').trim().length > 0) {
                            setReviewsExpanded(true);
                          }
                          setShowReviewForm(false);
                          setReviewText('');
                          setReviewRating(0);
                          alert('Thanks for your review!');
                          // Sync server-rendered data
                          router.refresh();
                        } catch (e) {
                          setReviewError(errorMessage(e, 'Failed to submit review'));
                        } finally {
                          setSubmittingReview(false);
                        }
                      }}
                      disabled={submittingReview}
                      className="px-4 py-2 rounded-md bg-brand-600 text-white dark:bg-brand-200 dark:text-slate-900 hover:bg-brand-700 dark:hover:bg-brand-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      {submittingReview ? 'Submitting…' : 'Submit Review'}
                    </button>
                  </div>
                </div>
              )}
                {loadingRecord ? (
                <p className="mt-4 text-xs text-slate-500">Loading details…</p>
              ) : null}
                {recordError ? (
                  <p className="mt-4 text-xs text-red-600 dark:text-red-400">{recordError}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    ) : null}
    <ConfirmDialog
      open={reviewToDelete !== null}
      title="Delete this review?"
      description={
        <p>
          {reviewToDelete && reviewToDelete.user_id === viewerId ? (
            'Your review'
          ) : (
            <>
              The review by{' '}
              <span className="font-medium text-slate-900 dark:text-white">
                {reviewToDelete?.author_name || 'Anonymous'}
              </span>
            </>
          )}{' '}
          of {name}, including its star rating, will be permanently deleted.
        </p>
      }
      confirmLabel="Delete review"
      onConfirm={() => (reviewToDelete ? deleteReview(reviewToDelete) : undefined)}
      onClose={() => setReviewToDelete(null)}
    />
    {deletable ? (
      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this provider?"
        description={
          <p>
            <span className="font-medium text-slate-900 dark:text-white">{name}</span> will be
            permanently deleted, along with its reviews and logo.
          </p>
        }
        confirmLabel="Delete provider"
        onConfirm={handleDelete}
        onClose={() => setConfirmingDelete(false)}
      />
    ) : null}
    </>
  );
}

export default ProviderCard;


