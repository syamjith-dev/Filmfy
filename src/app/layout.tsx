import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { PlayerProvider } from "@/context/PlayerContext";
import SplashScreen from "@/components/SplashScreen";
import VideoPlayer from "@/components/VideoPlayer";

export const metadata: Metadata = {
  title: {
    default: "FilmFy | The Movie Trailer Streaming",
    template: "%s | FilmFy",
  },
  description:
    "Discover and watch movie trailers, explore curated collections, and build your personal watchlist on Filmfy.",
  keywords: ["movies", "trailers", "tv shows", "filmfy", "entertainment"],
  icons: {
    icon: "/favicon.png",
  },
  manifest: "/manifest.json",
  verification: {
    google: "AYe1NWC2oHzixsKbYTpp22ndU06OQfD7M3srLd79VBo",
  },
  openGraph: {
    title: "FilmFy | The Movie Trailer Streaming",
    description:
      "Discover and watch movie trailers and enjoy curated collections on Filmfy.",
    type: "website",
    siteName: "FilmFy",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface font-sans text-zinc-100 antialiased selection:bg-brand selection:text-white">
        <AuthProvider>
          <PlayerProvider>
            <SplashScreen />
            {children}
            <VideoPlayer />
          </PlayerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
