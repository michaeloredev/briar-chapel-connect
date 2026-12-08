import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { serviceSections } from '@/lib/data/services';
import { PageHeader } from '@/components/common/PageHeader';
import ProviderList from '@/components/services/ProviderList';
import { auth } from '@clerk/nextjs/server';
import { getUserRole, hasRole } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';
import ServicesShell from '@/components/services/ServicesShell';
import RecommendProviderDialog from '@/components/services/RecommendProviderDialog';
import PendingProviders, { type PendingProvider } from '@/components/services/PendingProviders';
import { createAdminClient } from '@/lib/supabase/admin';
import { authorNames } from '@/lib/api/user-names';

export const metadata: Metadata = {
  title: 'Service • Briar Chapel Connect',
};

interface PageProps {
  params: Promise<{ category: string; service: string }>;
}

export default async function ServiceDetailListPage({ params }: PageProps) {
  const { category, service } = await params;
  const section = serviceSections.find((s) => s.slug === category);
  const item = section?.items.find((i) => i.slug === service);
  if (!section || !item) return notFound();

  const { userId } = await auth();
  const appRole = userId ? await getUserRole(userId) : 'client';
  const canManageProviders = hasRole(appRole, 'superadmin');

  // Fetch providers from Supabase filtered by category/service
  const supabase = await createClient();
  type ServiceRow = Pick<
    Database['public']['Tables']['services']['Row'],
    'id' | 'title' | 'summary' | 'details' | 'website' | 'contact_email' | 'contact_phone' | 'location' | 'category' | 'status' | 'image_url' | 'tags'
  >;
  const { data: rows, error } = await supabase
    .from('services')
    .select('id, title, summary, details, website, contact_email, contact_phone, location, category, status, image_url, tags')
    .eq('category', `${category}/${service}`)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .returns<ServiceRow[]>();

  if (error) {
    console.error('Failed to load providers:', error.message);
  }

  // Compute average ratings for all listed services in one query
  const serviceIds = (rows ?? []).map((r) => r.id);
  let avgByServiceId = new Map<string, { sum: number; count: number }>();
  if (serviceIds.length > 0) {
    type RatingRow = { service_id: string; rating: number };
    const { data: ratingsRows, error: ratingsError } = await supabase
      .from('service_reviews')
      .select('service_id, rating')
      .in('service_id', serviceIds)
      .returns<RatingRow[]>();
    if (ratingsError) {
      console.error('Failed to load service review ratings:', ratingsError.message);
    } else {
      avgByServiceId = ratingsRows.reduce((map, row) => {
        const key = row.service_id;
        const current = map.get(key) || { sum: 0, count: 0 };
        current.sum += Number(row.rating || 0);
        current.count += 1;
        map.set(key, current);
        return map;
      }, new Map<string, { sum: number; count: number }>());
    }
  }

  const providers =
    (rows ?? []).map((r) => {
      const stats = avgByServiceId.get(r.id);
      const rating = stats && stats.count > 0 ? stats.sum / stats.count : 0;
      return {
        id: r.id,
        name: r.title,
        summary: r.summary ?? undefined,
        details: r.details ?? undefined,
        tags: r.tags ?? undefined,
        imageUrl: r.image_url ?? undefined,
        website: r.website ?? undefined,
        phone: r.contact_phone ?? undefined,
        contactEmail: r.contact_email ?? undefined,
        location: r.location ?? undefined,
        rating,
        reviewCount: stats?.count ?? 0,
      };
    }) ?? [];

  // Recommendations waiting for review: superadmins only, read through the
  // service role because RLS shows no one a pending row.
  let pending: PendingProvider[] = [];
  if (canManageProviders) {
    type PendingRow = Pick<
      Database['public']['Tables']['services']['Row'],
      'id' | 'title' | 'summary' | 'website' | 'contact_phone' | 'contact_email' | 'recommendation_note' | 'user_id' | 'created_at'
    >;
    const { data: pendingRows, error: pendingError } = await createAdminClient()
      .from('services')
      .select('id, title, summary, website, contact_phone, contact_email, recommendation_note, user_id, created_at')
      .eq('category', `${category}/${service}`)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .returns<PendingRow[]>();
    if (pendingError) console.error('Failed to load pending providers:', pendingError.message);
    const names = await authorNames((pendingRows ?? []).map((r) => r.user_id));
    pending = (pendingRows ?? []).map((r) => ({
      id: r.id,
      name: r.title,
      summary: r.summary,
      website: r.website,
      phone: r.contact_phone,
      email: r.contact_email,
      note: r.recommendation_note,
      recommendedBy: names.get(r.user_id) ?? 'A neighbor',
      recommendedAt: r.created_at,
    }));
  }

  return (
    <ServicesShell
      header={
        <PageHeader
          title={item.title}
          description={item.description}
          actions={<RecommendProviderDialog signedIn={Boolean(userId)} sectionSlug={category} serviceSlug={service} />}
        />
      }
    >
      <PendingProviders providers={pending} />
      <ProviderList
        providers={providers}
        categorySlug={category}
        serviceSlug={service}
        canManageProviders={canManageProviders}
      />
    </ServicesShell>
  );
}
