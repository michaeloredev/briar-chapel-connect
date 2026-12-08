import { NextResponse, after } from 'next/server';
import type { Database } from '@/lib/supabase/types';
import { requireAuthSupabase } from '@/lib/supabase/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiBadRequest } from '@/lib/api/response';
import { authorNames } from '@/lib/api/user-names';
import { sendAdminEmail } from '@/lib/email/admin';
import { findProfaneField, profanityMessage } from '@/lib/moderation/profanity';
import {
  MAX_PENDING_RECOMMENDATIONS,
  parseRecommendation,
  type Recommendation,
  type RecommendationInput,
} from '@/lib/api/provider-recommendation';

/**
 * Tell the admin inbox a recommendation is waiting. Best effort: it is
 * already saved and shows to superadmins on its service page either way.
 */
async function notifyRecommendation(rec: Recommendation, userId: string, origin: string) {
  try {
    const name = (await authorNames([userId])).get(userId) ?? 'A neighbor';
    await sendAdminEmail({
      subject: `Provider recommendation: ${rec.name}`,
      text: [
        `${name} recommended a provider for review.`,
        '',
        `Name:     ${rec.name}`,
        `Service:  ${rec.category}`,
        `Summary:  ${rec.summary}`,
        `Website:  ${rec.website ?? '-'}`,
        `Phone:    ${rec.phone ?? '-'}`,
        `Email:    ${rec.email ?? '-'}`,
        `Account:  ${userId}`,
        '',
        rec.note ? `Why they recommend them:\n${rec.note}` : 'No note.',
        '',
        `Review it: ${origin}/services/${rec.category}`,
      ].join('\n'),
    });
  } catch (err) {
    console.error('[Providers][RECOMMEND] email failed:', err instanceof Error ? err.message : err);
  }
}

/**
 * POST /api/providers/recommend — any signed-in member suggests a provider.
 * It is saved as a 'pending' provider, hidden from everyone but superadmins
 * until one approves it at /api/providers/review.
 */
export async function POST(req: Request) {
  try {
    const parsed = parseRecommendation((await req.json()) as RecommendationInput);
    if (!parsed.ok) return apiBadRequest(parsed.error);
    const rec = parsed.value;

    const profane = findProfaneField({ name: rec.name, summary: rec.summary, note: rec.note });
    if (profane) return apiBadRequest(profanityMessage(profane));

    const { userId } = await requireAuthSupabase();
    const admin = createAdminClient();

    const { count, error: countError } = await admin
      .from('services')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'pending');
    if (countError) {
      console.error('[Providers][RECOMMEND] pending count error:', countError.message);
      return apiError(countError, 'Failed to send recommendation');
    }
    if ((count ?? 0) >= MAX_PENDING_RECOMMENDATIONS) {
      return apiBadRequest(
        `You already have ${MAX_PENDING_RECOMMENDATIONS} recommendations waiting for review. Please wait until one is reviewed.`,
      );
    }

    type Insert = Database['public']['Tables']['services']['Insert'];
    const insert: Insert = {
      user_id: userId,
      title: rec.name,
      summary: rec.summary,
      details: null,
      category: rec.category,
      contact_email: rec.email,
      contact_phone: rec.phone,
      location: null,
      website: rec.website,
      status: 'pending',
      image_url: null,
      recommendation_note: rec.note,
    };
    // RLS grants no write on this table, so the insert goes through the
    // service role, after the checks above.
    const { data, error } = await admin.from('services').insert(insert).select('id').single<{ id: string }>();
    if (error) {
      console.error('[Providers][RECOMMEND] insert error:', error.message);
      return apiError(error, 'Failed to send recommendation');
    }

    const origin = new URL(req.url).origin;
    after(() => notifyRecommendation(rec, userId, origin));

    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (err) {
    return apiError(err, 'Failed to send recommendation');
  }
}
