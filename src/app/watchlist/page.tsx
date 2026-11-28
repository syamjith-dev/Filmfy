"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, Play, Star, Trash2 } from "lucide-react";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import { WatchlistItem } from "@/types/movie";
import { TMDB_POSTER_URL } from "@/lib/constants";
import { useAuth } from "@/context/AuthContext";
import { usePlayer } from "@/context/PlayerContext";
import MovieTitleLogo from "@/components/MovieTitleLogo";

export default function WatchlistPage() {
  const { user, token, isReady, removeFromWatchlist } = useAuth();
  const { playTrailer, showToast } = usePlayer();

  const [movies, setMovies] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isReady) return;
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetch("/api/watchlist", {
      headers: { Authorization: token },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: WatchlistItem[]) => {
        if (!cancelled) setMovies(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setMovies([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isReady, token]);

  const handleRemove = async (movieId: number, title: string) => {
    const confirmed = window.confirm(
      `Remove "${title}" from your watchlist?`
    );
    if (!confirmed) return;

    const result = await removeFromWatchlist(movieId);
    if (result.ok) {
      setMovies((prev) => prev.filter((m) => m.movieId !== movieId));
      showToast(result.message, "success");
    } else {
      showToast(result.message, "error");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0a0a0a]">
      <NavBar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              <span className="text-[#e50914]">M</span>y Watchlist
            </h1>
          </div>
          {movies.length > 0 && (
            <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1 text-xs font-medium text-zinc-300">
              {movies.length} {movies.length === 1 ? "Title" : "Titles"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-xl bg-zinc-900"
              />
            ))}
          </div>
        ) : !user ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-12 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-[#e50914]" />
            <h2 className="mt-4 text-xl font-bold text-white">
              Sign in to view your watchlist
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Save your favorite movies and watch trailers anytime.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-flex rounded-md bg-[#e50914] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#f40612]"
            >
              Sign In
            </Link>
          </div>
        ) : movies.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-12 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-zinc-500" />
            <h2 className="mt-4 text-xl font-bold text-white">
              Your watchlist is empty
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Explore trending movies and add titles to watch later.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-md bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200"
            >
              Browse Movies
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {movies.map((movie) => (
              <div
                key={movie.movieId}
                className="flex flex-col gap-4 overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950 p-4 transition hover:border-zinc-700 sm:flex-row"
              >
                <Link
                  href={`/movie/${movie.movieId}`}
                  className="aspect-2/3 w-28 shrink-0 overflow-hidden rounded-lg bg-zinc-900 sm:w-32"
                >
                  {movie.poster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${TMDB_POSTER_URL}${movie.poster}`}
                      alt={movie.title}
                      className="h-full w-full object-cover transition hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-2 text-center text-xs text-zinc-500">
                      No Poster
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <Link
                      href={`/movie/${movie.movieId}`}
                      className="block hover:opacity-90"
                    >
                      <MovieTitleLogo
                        movieId={movie.movieId}
                        title={movie.title}
                        language={movie.original_language}
                        size="list"
                      />
                    </Link>

                    <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1 text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {movie.vote_average?.toFixed(1) ?? "N/A"}
                      </span>
                      <span>•</span>
                      <span className="uppercase">
                        {movie.original_language === "ml"
                          ? "Malayalam"
                          : movie.original_language}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                      {movie.overview || "No overview available."}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => playTrailer(movie.movieId, movie.title)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-zinc-200"
                    >
                      <Play className="h-3.5 w-3.5 fill-black" />
                      Watch Now
                    </button>

                    <button
                      onClick={() => handleRemove(movie.movieId, movie.title)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-red-500/50 hover:bg-red-950/60 hover:text-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
