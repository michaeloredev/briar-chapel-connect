import { NextResponse } from 'next/server';
import type { Database } from '@/lib/supabase/types';
import { requireAuthSupabase } from '@/lib/supabase/auth';
import { apiError, apiBadRequest } from '@/lib/api/response';
import { createAdminClient } from '@/lib/supabase/admin';
import { findProfaneField, profanityMessage } from '@/lib/moderation/profanity';
import { authorNames } from '@/lib/api/user-names';
import { getUserRole, hasRole } from '@/lib/auth/roles';

type Payload = {
  service_id?: string;
  rating?: number;
  comment?: string;
};

export async function POST(req: Request) {
  try {
    const body: Payload = await req.json();
    const service_id = (body.service_id || '').trim();
    const rating = Number(body.rating || 0);
    const comment = (body.comment || '').trim();

    if (!service_id) return apiBadRequest('Missing service_id');
    // Integer, not just finite: the rating column is an integer, so a value
    // like 4.6 was silently rounded up on insert.
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return apiBadRequest('rating must be a whole number between 1 and 5');
    }
    if (comment && comment.length > 2000) {
      return apiBadRequest('comment too long (max 2000 chars)');
    }
    if (findProfaneField({ review: comment })) return apiBadRequest(profanityMessage('review'));

    const { supabase, userId } = await requireAuthSupabase();

    type ServiceStatusRow = { id: string; status: 'active' | 'inactive' };
    const { data: service, error: serviceError } = await supabase
      .from('services')
      .select('id, status')
      .eq('id', service_id)
      .returns<ServiceStatusRow[]>()
      .single();

    if (serviceError || !service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }
    if (service.status !== 'active') {
      return apiBadRequest('Service is not active');
    }

    // Shown publicly on the provider card, so it goes through the same lookup
    // as comment authors, which never falls back to an email address. Null
    // shows as "Anonymous".
    const author_name = (await authorNames([userId])).get(userId) ?? null;

    type Insert = Database['public']['Tables']['service_reviews']['Insert'];
    const insert: Insert = {
      service_id,
      user_id: userId,
      rating,
      comment: comment || null,
      author_name,
    };

    // Written through the service role: there is no insert or update policy,
    // so the checks above cannot be skipped by writing to the table directly.
    const { data, error } = await createAdminClient()
      .from('service_reviews')
      .upsert(insert, {
        onConflict: 'service_id,user_id',
        ignoreDuplicates: false,
      })
      .select('*')
      .single();

    if (error) {
      console.error('[ServiceReviews][POST] upsert error:', error.message);
      return apiError(error, 'Failed to submit review');
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return apiError(err, 'Failed to submit review');
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim();
    if (!id) return apiBadRequest('Missing id');

    const { supabase, userId } = await requireAuthSupabase();
    // Reviewers delete their own review; admins can remove anyone's. The
    // owner-only RLS policy stops the latter, so moderation goes through the
    // service-role client, and only after the role check.
    const isModerator = hasRole(await getUserRole(userId), 'admin');

    const { data: deleted, error } = isModerator
      ? await createAdminClient().from('service_reviews').delete().eq('id', id).select('id')
      : await supabase
          .from('service_reviews')
          .delete()
          .eq('id', id)
          .eq('user_id', userId)
          .select('id');

    if (error) {
      if (error.code === '22P02') return apiBadRequest('invalid id');
      console.error('[ServiceReviews][DELETE] error:', error.message);
      return apiError(error, 'Failed to delete review');
    }
    if (!deleted || deleted.length === 0) {
      return NextResponse.json(
        { error: isModerator ? 'Review not found' : 'Review not found or not owned by user' },
        { status: 404 },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return apiError(err, 'Failed to delete review');
  }
}
