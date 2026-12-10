import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { MusicProvider } from "@/components/providers/music-provider";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { MiniPlayer } from "@/components/player/mini-player";
import "./globals.css";

// Self-hosted variable fonts (Inter + Playfair Display), so builds never
// depend on reaching Google Fonts.
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const playfair = localFont({
  src: [
    {
      path: "./fonts/playfair-display-latin-wght-normal.woff2",
      weight: "400 900",
      style: "normal",
    },
    {
      path: "./fonts/playfair-display-latin-wght-italic.woff2",
      weight: "400 900",
      style: "italic",
    },
  ],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Radio-Jockey — Where every frequency has a feeling.",
  description:
    "Discover music, tune into your mood, and experience the magic of radio in a whole new way.",
};

export const viewport: Viewport = {
  themeColor: "#090807",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen bg-ink font-sans text-cream antialiased">
        <MusicProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
          <MiniPlayer />
        </MusicProvider>
      </body>
    </html>
  );
}
