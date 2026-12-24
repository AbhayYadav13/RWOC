import type { Metadata } from "next";
import HomeClient from "./(marketing)/home-client";

export const metadata: Metadata = {
  title: "MMMUT Events & Reso | RWOC, Quizzes, Competitions",
  description:
    "Official MMMUT Reso events portal for MMMUT students in India. Explore RWOC, tech events, quizzes, and competitions. Register your team and track rankings.",
  keywords: [
    "MMMUT events",
    "MMMUT Reso events",
    "Reso events",
    "RWOC",
    "Reso Winter of Code",
    "MMMUT competitions",
    "MMMUT quizzes",
    "MMMUT student events",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "MMMUT Events & Reso | RWOC, Quizzes, Competitions",
    description:
      "Official MMMUT Reso events portal for MMMUT students in India. Explore RWOC, tech events, quizzes, and competitions.",
    url: "https://events.mmmut.xyz",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "MMMUT Reso Events",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MMMUT Events & Reso | RWOC, Quizzes, Competitions",
    description:
      "Official MMMUT Reso events portal for MMMUT students in India. Explore RWOC, tech events, quizzes, and competitions.",
    images: ["/og-image.png"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "MMMUT Reso Events",
  url: "https://events.mmmut.xyz",
  inLanguage: "en-IN",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://events.mmmut.xyz/events?query={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient />
    </>
  );
}
