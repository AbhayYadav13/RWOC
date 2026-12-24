import type { Metadata } from "next";
import { Outfit, Syne, IBM_Plex_Mono } from "next/font/google";
import ClientProviders from "../components/ClientProviders";
import "./globals.css";

// Primary font - Modern, clean variable font
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Display font - Bold, expressive for headings
const syne = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// Mono font - Technical, clean for code
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://events.mmmut.xyz"),
  title: "MMMUT Reso Events | MMMUT",
  description:
    "The official event portal for MMMUT Reso. Explore and participate in the latest technical events, workshops, and competitions at Madan Mohan Malaviya University of Technology (MMMUT).",
  keywords:
    "MMMUT Reso, MMMUT events, MMMUT, Reso, Reso Winter of Code, RWOC, Hackathon, Coding Competition, Technical Events, Quiz, MMMUT workshops, MMMUT competitions",
  authors: [{ name: "Reso Team" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "MMMUT Reso Events | MMMUT",
    description:
      "The official event portal for MMMUT Reso. Explore and participate in the latest technical events, workshops, and competitions at MMMUT.",
    url: "https://events.mmmut.xyz",
    siteName: "MMMUT Reso Events",
    locale: "en_US",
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
    title: "MMMUT Reso Events | MMMUT",
    description: "The official event portal for MMMUT Reso. Explore and participate in the latest technical events, workshops, and competitions at MMMUT.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport = {
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${outfit.variable} ${syne.variable} ${ibmPlexMono.variable} font-sans antialiased bg-black text-white`}>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
