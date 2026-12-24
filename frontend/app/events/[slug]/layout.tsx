import type { Metadata } from "next";

const apiBase =
  process.env.NEXT_PUBLIC_API_URL || "https://events.mmmut.xyz/api";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fallbackTitle = "MMMUT Event | Reso & RWOC";
  const fallbackDescription =
    "Explore MMMUT Reso events, RWOC challenges, and quizzes. Register your team and track progress.";

  try {
    const res = await fetch(`${apiBase}/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      return {
        title: fallbackTitle,
        description: fallbackDescription,
        alternates: { canonical: `/events/${slug}` },
      };
    }

    const payload = await res.json();
    const event = payload?.data || payload;
    const title = event?.title
      ? `${event.title} | MMMUT Reso Events`
      : fallbackTitle;
    const description = event?.description || fallbackDescription;

    return {
      title,
      description,
      keywords: [
        "MMMUT events",
        "MMMUT Reso events",
        "Reso events",
        "RWOC",
        "MMMUT competitions",
      ],
      alternates: {
        canonical: `/events/${slug}`,
      },
      openGraph: {
        title,
        description,
        url: `https://events.mmmut.xyz/events/${slug}`,
        type: "article",
        images: [
          {
            url: "/og-image.png",
            width: 1200,
            height: 630,
            alt: event?.title || "MMMUT Reso Events",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: ["/og-image.png"],
      },
    };
  } catch {
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      alternates: { canonical: `/events/${slug}` },
    };
  }
}

export default function EventDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
