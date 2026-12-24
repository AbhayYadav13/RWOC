import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All MMMUT Events | Reso & RWOC",
  description:
    "Browse all MMMUT Reso events, competitions, and RWOC activities. Find registration details, schedules, and updates for MMMUT students.",
  keywords: [
    "MMMUT events",
    "Reso events",
    "MMMUT competitions",
    "RWOC events",
    "MMMUT student activities",
  ],
  alternates: {
    canonical: "/events",
  },
  openGraph: {
    title: "All MMMUT Events | Reso & RWOC",
    description:
      "Browse all MMMUT Reso events, competitions, and RWOC activities.",
    url: "https://events.mmmut.xyz/events",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "MMMUT Events",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "All MMMUT Events | Reso & RWOC",
    description:
      "Browse all MMMUT Reso events, competitions, and RWOC activities.",
    images: ["/og-image.png"],
  },
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
