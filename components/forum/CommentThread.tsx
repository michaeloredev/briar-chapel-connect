'use client';

import * as React from 'react';
import { SignedIn, SignedOut, SignInButton, useAuth } from '@clerk/nextjs';
import { useRole } from '@/components/auth/RoleProvider';
import CommentComposer from './CommentComposer';
import CommentItem, { Comment } from './CommentItem';
import { errorMessage, responseError } from '@/lib/utils/errors';

type Props = {
  entityType: string;
  entityId: string;
  className?: string;
  /** Section heading; null when the page already names the section (a group's Discussion tab). */
  heading?: string | null;
  /**
   * False makes the thread read-only for a signed-in visitor who may not post
   * here, showing `readOnlyNotice` in place of the composer. The API and RLS
   * enforce the same rule; this only spares people a form that would fail.
   */
  canPost?: boolean;
  readOnlyNotice?: React.ReactNode;
  /**
   * The viewer moderates this thread beyond their site role, e.g. a group's
   * owner on its discussion. Only shows delete buttons; /api/comments checks.
   */
  canModerate?: boolean;
};

export default function CommentThread({
  entityType,
  entityId,
  className = '',
  heading = 'Comments',
  canPost = true,
  readOnlyNotice,
  canModerate = false,
}: Props) {
  const { userId } = useAuth();
  const { hasRole } = useRole();
  const [comments, setComments] = React.useState<Comment[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/comments?entity_type=${encodeURIComponent(entityType)}&entity_id=${encodeURIComponent(entityId)}`);
      if (!res.ok) {
        throw new Error(await responseError(res, 'Failed to load comments'));
      }
      const data = (await res.json()) as Comment[];
      setComments(data);
    } catch (e) {
      setError(errorMessage(e, 'Failed to load comments'));
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  React.useEffect(() => {
    load();
  }, [load]);

  async function postWithImages(content: string, images: string[], parent_id?: string) {
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity_type: entityType,
        entity_id: entityId,
        parent_id,
        content,
        images,
      }),
    });
    if (!res.ok) {
      throw new Error(await responseError(res, 'Failed to post comment'));
    }
    await load();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/comments?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) {
      throw new Error(await responseError(res, 'Failed to delete comment'));
    }
    await load();
  }

  function canDelete(c: Comment) {
    if (!userId) return false;
    return c.user_id === userId || canModerate || hasRole('admin');
  }

  function buildTree(list: Comment[]): { roots: Comment[]; childrenByParent: Map<string, Comment[]> } {
    const byId = new Map(list.map((c) => [c.id, c]));
    const childrenByParent = new Map<string, Comment[]>();
    const roots: Comment[] = [];

    // Only two levels are rendered, so a reply stored deeper than that is grouped
    // under its top-level ancestor instead of being left out of the thread.
    function findRootId(comment: Comment): string {
      const seen = new Set<string>([comment.id]);
      let current = comment;
      while (current.parent_id) {
        const parent = byId.get(current.parent_id);
        if (!parent || seen.has(parent.id)) break;
        seen.add(parent.id);
        current = parent;
      }
      return current.id;
    }

    for (const c of list) {
      if (!c.parent_id) {
        roots.push(c);
        continue;
      }
      const rootId = findRootId(c);
      const root = rootId === c.id ? null : byId.get(rootId);
      if (!root || root.parent_id) {
        // No reachable top-level ancestor: show the reply on its own rather than drop it.
        roots.push(c);
        continue;
      }
      const arr = childrenByParent.get(rootId) || [];
      arr.push(c);
      childrenByParent.set(rootId, arr);
    }
    return { roots, childrenByParent };
  }

  const tree = comments ? buildTree(comments) : null;

  return (
    <div className={className}>
      {heading ? (
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {heading}
          {comments?.length ? (
            <span className="ml-2 font-sans text-lg font-normal text-slate-600 dark:text-slate-400">{comments.length}</span>
          ) : null}
        </h2>
      ) : null}
      {loading ? <p className="mt-3 text-slate-600 dark:text-slate-400">Loading comments…</p> : null}
      {error ? <p className="mt-3 text-red-700 dark:text-red-300">{error}</p> : null}
      <div className={heading ? 'mt-4' : ''}>
        <SignedIn>
          {canPost ? (
            <CommentComposer onSubmit={(text, images) => postWithImages(text, images)} />
          ) : (
            readOnlyNotice ?? null
          )}
        </SignedIn>
        <SignedOut>
          <SignInButton mode="modal">
            <button className="inline-flex min-h-11 items-center font-semibold text-brand-600 hover:underline dark:text-brand-300">
              Sign in to comment
            </button>
          </SignInButton>
        </SignedOut>
      </div>
      <div className="mt-6">
        {!comments || comments.length === 0 ? (
          loading ? null : <p className="text-slate-600 dark:text-slate-300">No comments yet. Start the conversation.</p>
        ) : (
          <ul className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-700 dark:border-slate-700">
            {tree!.roots.map((c) => (
              <CommentItem
                key={c.id}
                comment={c}
                replies={tree!.childrenByParent.get(c.id) || []}
                onReply={(pid, text, images) => postWithImages(text, images, pid)}
                onDelete={(id) => handleDelete(id)}
                canDelete={canDelete}
                canReply={canPost}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}


