import { NextResponse, after } from 'next/server';
import type { Database } from '@/lib/supabase/types';
import { requireAuthSupabase } from '@/lib/supabase/auth';
import { createClient } from '@/lib/supabase/server';
import { eventsReader } from '@/lib/api/event-reader';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserRole, hasRole } from '@/lib/auth/roles';
import { apiError, apiBadRequest, apiForbidden } from '@/lib/api/response';
import { authorNames } from '@/lib/api/user-names';
import { ownImageUrls } from '@/lib/api/upload';
import { groupAccess, isGroupMember, loadGroupPrivacy } from '@/lib/api/group-membership';
import { auth } from '@clerk/nextjs/server';
import { findProfaneField, profanityMessage } from '@/lib/moderation/profanity';
import { MAX_POST_PHOTOS } from '@/lib/data/photo-limits';
import { notifySellerOfComment } from '@/lib/api/marketplace-notify';

type PostBody = {
  entity_type?: string;
  entity_id?: string;
  parent_id?: string | null;
  content?: string;
  images?: string[];
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const entity_type = (url.searchParams.get('entity_type') || '').trim();
  const entity_id = (url.searchParams.get('entity_id') || '').trim();
  if (!entity_type || !entity_id) {
    return apiBadRequest('Missing entity_type or entity_id');
  }

  // A private group's thread is for its members (and site admins). This route
  // is public, so check here, then read through the service role -- the anon
  // client would be filtered by can_read_group() and see nothing.
  // An event's thread follows the event: members-only for a private group's
  // event, which eventsReader() and RLS work out between them.
  let reader = entity_type === 'event' ? await eventsReader() : await createClient();
  if (entity_type === 'news_post') {
    // News is members-only, replies included; RLS hides them from the anon
    // client too, so read with the caller's own token.
    try {
      reader = (await requireAuthSupabase()).supabase;
    } catch (err) {
      return apiError(err, 'Failed to load comments');
    }
  } else if (entity_type === 'group') {
    const group = await loadGroupPrivacy(entity_id);
    if (!group) return NextResponse.json({ error: 'Group not found' }, { status: 404 });
    if (group.is_private) {
      const { userId } = await auth();
      if (!(await groupAccess(group, userId ?? null)).canRead) {
        return apiForbidden('This group is private.');
      }
      reader = createAdminClient();
    }
  }

  type Row = Database['public']['Tables']['comments']['Row'];
  const { data, error } = await reader
    .from('comments')
    .select('*')
    .eq('entity_type', entity_type)
    .eq('entity_id', entity_id)
    .order('created_at', { ascending: true })
    .returns<Row[]>();

  if (error) {
    console.error('[Comments][GET] error:', error.message);
    return apiError(error, 'Failed to load comments');
  }
  const rows = data ?? [];
  const names = await authorNames(rows.map((row) => row.user_id));
  const withAuthors = rows.map((row) => ({ ...row, author_name: names.get(row.user_id) ?? null }));
  return NextResponse.json(withAuthors, { status: 200 });
}

export async function POST(req: Request) {
  try {
    const body: PostBody = await req.json();
    const entity_type = (body.entity_type || '').trim();
    const entity_id = (body.entity_id || '').trim();
    const parent_id = (body.parent_id || '')?.trim() || null;
    const content = (body.content || '').trim();

    if (!entity_type || !entity_id || !content) {
      return apiBadRequest('Missing required fields');
    }
    if (findProfaneField({ comment: content })) return apiBadRequest(profanityMessage('comment'));

    const { supabase, userId } = await requireAuthSupabase();
    const images = ownImageUrls(body.images, 'comment-images', userId, MAX_POST_PHOTOS);
    if (!images) return apiBadRequest('invalid images');

    // Group discussion is members-only. The comments insert policy enforces
    // this too; checking here turns the refusal into a message people can act on.
    if (entity_type === 'group' && !(await isGroupMember(entity_id, userId))) {
      return apiForbidden('Join the group to comment');
    }
    if (entity_type === 'news_post') {
      const { data: post, error: postError } = await createAdminClient()
        .from('news_posts')
        .select('id')
        .eq('id', entity_id)
        .maybeSingle<{ id: string }>();
      if (postError && postError.code !== '22P02') {
        console.error('[Comments][POST] news post lookup error:', postError.message);
        return apiError(postError, 'Failed to create comment');
      }
      if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (parent_id) {
      type Row = Database['public']['Tables']['comments']['Row'];
      const { data: parent, error: parentError } = await supabase
        .from('comments')
        .select('id, parent_id, entity_type, entity_id')
        .eq('id', parent_id)
        .maybeSingle<Pick<Row, 'id' | 'parent_id' | 'entity_type' | 'entity_id'>>();

      if (parentError) {
        console.error('[Comments][POST] parent lookup error:', parentError.message);
        return apiError(parentError, 'Failed to create comment');
      }
      if (!parent) {
        return apiBadRequest('Parent comment not found');
      }
      if (parent.entity_type !== entity_type || parent.entity_id !== entity_id) {
        return apiBadRequest('Parent comment belongs to a different item');
      }
      if (parent.parent_id) {
        return apiBadRequest('Replies are limited to two levels');
      }
    }

    type Insert = Database['public']['Tables']['comments']['Insert'];
    const insert: Insert = {
      user_id: userId,
      entity_type,
      entity_id,
      parent_id,
      content,
      images,
    };

    // Written through the service role: there is no insert policy, so the
    // checks above (profanity, membership, parent) cannot be skipped by
    // writing to the table directly.
    const { data, error } = await createAdminClient()
      .from('comments')
      .insert(insert)
      .select('*')
      .single();

    if (error) {
      console.error('[Comments][POST] insert error:', error.message);
      return apiError(error, 'Failed to create comment');
    }

    // Tell the seller about a comment on their listing. after() sends it once
    // the response is out, so the commenter never waits on email.
    if (entity_type === 'marketplace_item') {
      const origin = new URL(req.url).origin;
      after(() => notifySellerOfComment({ listingId: entity_id, commenterId: userId, content, origin }));
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return apiError(err, 'Failed to create comment');
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const id = (url.searchParams.get('id') || '').trim();
    if (!id) return apiBadRequest('Missing id');

    const { supabase, userId } = await requireAuthSupabase();
    const role = await getUserRole(userId);
    let isModerator = hasRole(role, 'admin');

    // A group's owner and group admins moderate its own discussion, and only
    // that: being a manager of one group gives nothing anywhere else.
    if (!isModerator) {
      const { data: target } = await createAdminClient()
        .from('comments')
        .select('entity_type, entity_id, user_id')
        .eq('id', id)
        .maybeSingle<{ entity_type: string; entity_id: string; user_id: string }>();
      if (target && target.entity_type === 'group' && target.user_id !== userId) {
        const group = await loadGroupPrivacy(target.entity_id);
        isModerator = group !== null && (await groupAccess(group, userId)).canModerate;
      }
    }

    // The owner-only RLS policy blocks moderators from deleting other users'
    // comments, so moderation goes through the service-role client instead.
    const { data: deleted, error } = isModerator
      ? await createAdminClient().from('comments').delete().eq('id', id).select('id')
      : await supabase.from('comments').delete().eq('id', id).eq('user_id', userId).select('id');

    if (error) {
      console.error('[Comments][DELETE] error:', error.message);
      return apiError(error, 'Failed to delete comment');
    }
    if (!deleted || deleted.length === 0) {
      return NextResponse.json(
        { error: isModerator ? 'Comment not found' : 'Comment not found or not owned by user' },
        { status: 404 },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return apiError(err, 'Failed to delete comment');
  }
}
