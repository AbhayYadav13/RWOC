import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://events.mmmut.xyz';
  const apiBase = process.env.NEXT_PUBLIC_API_URL || `${baseUrl}/api`;
  const now = new Date();

  let events: Array<{ slug?: string; updatedAt?: string; eventStart?: string }> = [];

  try {
    const res = await fetch(`${apiBase}/events`, {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const payload = await res.json();
      const list =
        payload?.data ?? payload?.events ?? payload ?? [];
      if (Array.isArray(list)) {
        events = list;
      }
    }
  } catch {
    // noop - fallback to base sitemap
  }

  const eventEntries = events
    .filter(e => e?.slug)
    .map(e => ({
      url: `${baseUrl}/events/${e.slug}`,
      lastModified: new Date(e.updatedAt || e.eventStart || now),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/events`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...eventEntries,
  ];
}
