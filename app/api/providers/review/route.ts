import { NextResponse } from 'next/server';
import { requireAuthSupabase } from '@/lib/supabase/auth';
import { requireRole } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { apiError, apiBadRequest } from '@/lib/api/response';
import { UUID_PATTERN } from '@/lib/api/group-membership';

/**
 * POST /api/providers/review — approve or reject a recommended provider.
 * Superadmins only. Body: { id, decision: 'approve' | 'reject' }.
 * Approving makes it live and clears the private note; rejecting deletes it.
 * Both act only on a row that is still pending, so two superadmins deciding
 * at once can't approve one the other just rejected.
 */
export async function POST(req: Request) {
  try {
    const body: { id?: string; decision?: string } = await req.json();
    const id = (body.id || '').trim();
    if (!UUID_PATTERN.test(id)) return apiBadRequest('Missing or invalid id');
    if (body.decision !== 'approve' && body.decision !== 'reject') {
      return apiBadRequest('decision must be approve or reject');
    }

    const { userId } = await requireAuthSupabase();
    await requireRole(userId, 'superadmin');

    const admin = createAdminClient();
    const pending = admin.from('services');
    const { data, error } =
      body.decision === 'approve'
        ? await pending
            .update({ status: 'active', recommendation_note: null })
            .eq('id', id)
            .eq('status', 'pending')
            .select('id')
        : await pending.delete().eq('id', id).eq('status', 'pending').select('id');

    if (error) {
      console.error('[Providers][REVIEW] error:', error.message);
      return apiError(error, 'Failed to review recommendation');
    }
    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'This recommendation was already reviewed or no longer exists.' }, { status: 404 });
    }
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return apiError(err, 'Failed to review recommendation');
  }
}
