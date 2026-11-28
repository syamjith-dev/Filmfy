import React from "react";
import NavBar from "@/components/NavBar";
import Banner from "@/components/Banner";
import BrowseFilter from "@/components/BrowseFilter";
import Footer from "@/components/Footer";
import { discoverMovies, getMovieLogo, getPopularMovies } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [trending, popular, tamil, action, telugu, horror] =
    await Promise.all([
      discoverMovies({ language: "ml" }).catch(() => []),
      getPopularMovies(1).catch(() => []),
      discoverMovies({ language: "ta" }).catch(() => []),
      discoverMovies({ language: "ml", genre: "28" }).catch(() => []),
      discoverMovies({ language: "te" }).catch(() => []),
      discoverMovies({ language: "ml", genre: "27" }).catch(() => []),
    ]);

  const heroPool = trending.filter((m) => m.backdrop_path);
  const initialHero = heroPool[0] ?? trending[0] ?? popular[0] ?? null;

  const prefetchCandidates = heroPool.slice(0, 8);
  const logoEntries = await Promise.all(
    prefetchCandidates.map(async (movie) => {
      const logo = await getMovieLogo(movie.id, movie.original_language).catch(
        () => null
      );
      return [movie.id, logo] as const;
    })
  );

  const initialLogos: Record<number, string | null> = Object.fromEntries(
    logoEntries.filter((entry): entry is readonly [number, string] =>
      Boolean(entry[1])
    )
  );
  const initialLogo = initialHero
    ? initialLogos[initialHero.id] ?? null
    : null;

  const categoryRows = [
    { id: "popular", title: "Popular Movies", movies: popular },
    { id: "tamil", title: "Tamil Movies", movies: tamil },
    { id: "action", title: "Top Rated Action", movies: action },
    { id: "telugu", title: "Telugu Movies", movies: telugu },
    { id: "horror", title: "Horror Nights", movies: horror },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <NavBar />
      <main className="flex-1">
        <Banner
          initialMovies={trending.length > 0 ? trending : popular}
          initialHero={initialHero}
          initialLogo={initialLogo}
          initialLogos={initialLogos}
          title="Trending Now"
        />
        <BrowseFilter rows={categoryRows} />
      </main>
      <Footer />
    </div>
  );
}
