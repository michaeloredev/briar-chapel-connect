import { NextResponse } from 'next/server';
import type { Database } from '@/lib/supabase/types';
import { requireAuthSupabase } from '@/lib/supabase/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserRole, hasRole } from '@/lib/auth/roles';
import { apiError, apiBadRequest } from '@/lib/api/response';
import { ownImageUrls } from '@/lib/api/upload';
import { cleanUpAfterListings } from '@/lib/api/marketplace-cleanup';
import { isMarketplaceCategory } from '@/lib/data/marketplace-categories';
import { findProfaneField, profanityMessage } from '@/lib/moderation/profanity';
import { MAX_POST_PHOTOS } from '@/lib/data/photo-limits';

type Payload = {
  title?: string;
  description?: string;
  category?: string;
  price?: number;
  condition?: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  location?: string;
  images?: string[];
  contact?: string;
};

export async function POST(req: Request) {
  try {
    const body: Payload = await req.json();
    const title = (body.title || '').trim();
    const description = (body.description || '').trim();
    const category = (body.category || 'general').trim() || 'general';
    const price = Number(body.price || 0);
    const condition = body.condition ?? 'good';
    const location = (body.location || 'Road').trim() || 'Road';
    const contact = (body.contact || '').trim() || null;

    if (!title) return apiBadRequest('Missing title');
    const profane = findProfaneField({ title, description, location, 'contact info': contact });
    if (profane) return apiBadRequest(profanityMessage(profane));
    if (!isMarketplaceCategory(category)) return apiBadRequest('Invalid category');
    if (!Number.isFinite(price) || price < 0) return apiBadRequest('Invalid price');

    const { userId } = await requireAuthSupabase();
    const images = ownImageUrls(body.images, 'marketplace-images', userId, MAX_POST_PHOTOS);
    if (!images) return apiBadRequest('invalid images');
    // Every new listing needs a photo: the marketplace is browsed by picture.
    // Older listings without one stay up; there is no edit route to re-check.
    if (images.length === 0) return apiBadRequest('Add at least one photo of the item.');
    type Insert = Database['public']['Tables']['marketplace_items']['Insert'];
    const insert: Insert = {
      user_id: userId,
      title,
      description,
      category,
      price,
      condition,
      location,
      status: 'available',
      images,
      contact,
    };

    // Written through the service role: there is no insert policy, so the
    // checks above cannot be skipped by writing to the table directly.
    const { data, error } = await createAdminClient()
      .from('marketplace_items')
      .insert(insert)
      .select('*')
      .single();

    if (error) {
      console.error('[MarketplaceItems][POST] insert error:', error.message);
      return apiError(error, 'Failed to create item');
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return apiError(err, 'Failed to create item');
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim();
    if (!id) return apiBadRequest('Missing id');

    const { supabase, userId } = await requireAuthSupabase();
    // Sellers delete their own listing; admins can remove anyone's. The
    // owner-only RLS policy stops the latter, so moderation goes through the
    // service-role client, and only after the role check.
    const isModerator = hasRole(await getUserRole(userId), 'admin');
    const notFound = isModerator ? 'Item not found' : 'Item not found or not owned by user';

    type Row = Database['public']['Tables']['marketplace_items']['Row'];
    type Target = Pick<Row, 'id' | 'user_id' | 'images'>;
    const { data: item, error: fetchError } = isModerator
      ? await createAdminClient()
          .from('marketplace_items')
          .select('id, user_id, images')
          .eq('id', id)
          .maybeSingle<Target>()
      : await supabase
          .from('marketplace_items')
          .select('id, user_id, images')
          .eq('id', id)
          .eq('user_id', userId)
          .maybeSingle<Target>();

    if (fetchError) {
      if (fetchError.code === '22P02') return apiBadRequest('invalid id');
      console.error('[MarketplaceItems][DELETE] fetch error:', fetchError.message);
      return apiError(fetchError, 'Failed to delete item');
    }
    if (!item) return NextResponse.json({ error: notFound }, { status: 404 });

    const { data: deleted, error } = isModerator
      ? await createAdminClient().from('marketplace_items').delete().eq('id', id).select('id')
      : await supabase
          .from('marketplace_items')
          .delete()
          .eq('id', id)
          .eq('user_id', userId)
          .select('id');

    if (error) {
      console.error('[MarketplaceItems][DELETE] error:', error.message);
      return apiError(error, 'Failed to delete item');
    }
    if (!deleted || deleted.length === 0) {
      return NextResponse.json({ error: notFound }, { status: 404 });
    }

    // Comments and photos go with it. Skipped without the service-role key
    // (local setups), which leaves them behind rather than failing.
    if (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
      await cleanUpAfterListings(createAdminClient(), [item]);
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return apiError(err, 'Failed to delete item');
  }
}
