import type { NextResponse } from 'next/server';
import { requireAuthSupabase } from '@/lib/supabase/auth';
import { requireRole } from '@/lib/auth/roles';
import { apiError } from '@/lib/api/response';
import { handleFileDelete, handleFileUpload } from '@/lib/api/upload';

/**
 * Provider logos are only ever set by a superadmin through the provider
 * form, so uploading one needs the same role as creating the provider.
 * Returns the error response, or null when the caller is allowed.
 */
async function refuseUnlessSuperadmin(): Promise<NextResponse | null> {
  try {
    const { userId } = await requireAuthSupabase();
    await requireRole(userId, 'superadmin');
    return null;
  } catch (err) {
    return apiError(err, 'Not allowed to manage provider logos');
  }
}

export async function POST(req: Request) {
  return (await refuseUnlessSuperadmin()) ?? handleFileUpload(req, 'service-images');
}

/** Lets the provider form clean up a logo it uploaded when the save then fails. */
export async function DELETE(req: Request) {
  return (await refuseUnlessSuperadmin()) ?? handleFileDelete(req, 'service-images');
}
