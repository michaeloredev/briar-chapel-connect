'use client';

import * as React from 'react';
import { SignedIn } from '@clerk/nextjs';
import CommentComposer from './CommentComposer';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import PhotoGallery from '@/components/ui/PhotoGallery';
import { formatPostTime } from '@/lib/utils/date';

export type Comment = {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  parent_id: string | null;
  content: string;
  images?: string[];
  /** Resolved from Clerk by GET /api/comments; null when the account has no name. */
  author_name?: string | null;
};

type Props = {
  comment: Comment;
  replies: Comment[];
  /** Top-level comment that replies attach to. Omitted for top-level comments. */
  rootId?: string;
  onReply: (parentId: string, content: string, images: string[]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  canDelete: (c: Comment) => boolean;
  /** False hides Reply, for read-only threads (e.g. a group you haven't joined). */
  canReply?: boolean;
};

export default function CommentItem({ comment, replies, rootId, onReply, onDelete, canDelete, canReply = true }: Props) {
  const [showReply, setShowReply] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  // Threads are capped at two levels: replies to a reply attach to its top-level comment.
  const replyTargetId = rootId ?? comment.id;

  return (
    <li className={rootId ? 'pt-4' : 'py-5'}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-semibold text-slate-900 dark:text-white">{comment.author_name || 'Community member'}</span>
        <time dateTime={comment.created_at} className="text-sm text-slate-600 dark:text-slate-400">
          {formatPostTime(comment.created_at)}
        </time>
      </div>
      <div className="mt-1 max-w-prose whitespace-pre-wrap text-slate-800 dark:text-slate-200">{comment.content}</div>
      {Array.isArray(comment.images) && comment.images.length > 0 ? (
        <PhotoGallery images={comment.images} className="mt-2 flex flex-wrap gap-2" label="Comment photo" />
      ) : null}
      <div className="-ml-2 mt-1 flex items-center text-sm font-semibold">
        <SignedIn>
          {canReply ? (
            <button
              type="button"
              onClick={() => setShowReply((v) => !v)}
              className="inline-flex min-h-10 items-center rounded-lg px-2 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {showReply ? 'Cancel' : 'Reply'}
            </button>
          ) : null}
          {canDelete(comment) ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex min-h-10 items-center rounded-lg px-2 text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/30"
            >
              Delete
            </button>
          ) : null}
        </SignedIn>
      </div>
      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this comment?"
        description={
          <p>
            {replies.length > 0
              ? `This comment and its ${replies.length === 1 ? 'reply' : `${replies.length} replies`} will be permanently deleted.`
              : 'This comment will be permanently deleted.'}
          </p>
        }
        confirmLabel="Delete comment"
        onConfirm={() => onDelete(comment.id)}
        onClose={() => setConfirmingDelete(false)}
      />
      {showReply ? (
        <div className="mt-3">
          <SignedIn>
            <CommentComposer
              placeholder="Write a reply…"
              onSubmit={async (text, images) => {
                await onReply(replyTargetId, text, images);
                setShowReply(false);
              }}
            />
          </SignedIn>
        </div>
      ) : null}
      {replies.length > 0 ? (
        <ul className="mt-2 border-l-2 border-slate-200 pl-4 sm:pl-5 dark:border-slate-700">
          {replies.map((r) => (
            <CommentItem
              key={r.id}
              comment={r}
              replies={[]}
              rootId={replyTargetId}
              onReply={onReply}
              onDelete={onDelete}
              canDelete={canDelete}
              canReply={canReply}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}


