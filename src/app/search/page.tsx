"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Play, Plus, Check, Search, Star } from "lucide-react";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import { Movie } from "@/types/movie";
import { TMDB_POSTER_URL } from "@/lib/constants";
import { usePlayer } from "@/context/PlayerContext";
import { useAuth } from "@/context/AuthContext";
import MovieTitleLogo from "@/components/MovieTitleLogo";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedPosters, setFailedPosters] = useState<Set<number>>(
    () => new Set()
  );

  const { playTrailer, showToast } = usePlayer();
  const { watchlistIds, addToWatchlist } = useAuth();

  const runSearch = useCallback(
    async (q: string, signal?: AbortSignal) => {
      if (!q.trim()) {
        setResults([]);
        setErrorMsg(null);
        return;
      }

      setLoading(true);
      setErrorMsg(null);

      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(q.trim())}`,
          { signal }
        );
        const data: { results?: Movie[]; message?: string } = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Unable to search TMDB right now.");
        }
        setResults(data.results ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResults([]);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Search request failed. Check your connection and try again."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    setQuery(initialQuery);
    const controller = new AbortController();
    runSearch(initialQuery, controller.signal);
    return () => controller.abort();
  }, [initialQuery, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleAdd = async (movie: Movie) => {
    const res = await addToWatchlist(movie);
    showToast(res.message, res.ok ? "success" : "error");
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Search Movies
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Find trailers, ratings, streaming info, and add titles to your list
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-md items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 focus-within:border-brand"
        >
          <Search className="mr-2.5 h-4 w-4 shrink-0 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by movie title..."
            className="min-w-0 w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            className="ml-2 shrink-0 rounded-md bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover"
          >
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-2/3 animate-pulse rounded-xl bg-zinc-900"
            />
          ))}
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center">
          <p className="text-base font-semibold text-white">Search failed</p>
          <p className="mt-1 text-sm text-zinc-400">{errorMsg}</p>
          <button
            onClick={() => runSearch(initialQuery)}
            className="mt-4 rounded-md bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover"
          >
            Retry
          </button>
        </div>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
          {results.map((movie) => {
            const isAdded = watchlistIds.includes(movie.id);
            const hasPoster =
              Boolean(movie.poster_path) && !failedPosters.has(movie.id);
            const hasRating =
              typeof movie.vote_average === "number" && movie.vote_average > 0;

            return (
              <div
                key={movie.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950 transition hover:border-zinc-700"
              >
                <Link
                  href={`/movie/${movie.id}`}
                  className="relative aspect-2/3 w-full overflow-hidden bg-zinc-900"
                >
                  {hasPoster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${TMDB_POSTER_URL}${movie.poster_path}`}
                      alt={movie.title}
                      loading="lazy"
                      onError={() =>
                        setFailedPosters((prev) => {
                          const next = new Set(prev);
                          next.add(movie.id);
                          return next;
                        })
                      }
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-center text-xs font-medium text-zinc-400">
                      {movie.title}
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <Link
                      href={`/movie/${movie.id}`}
                      className="block hover:opacity-90"
                    >
                      <MovieTitleLogo
                        movieId={movie.id}
                        title={movie.title}
                        language={movie.original_language}
                        size="card"
                      />
                    </Link>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-400">
                      {hasRating && (
                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                          <Star className="h-3 w-3 fill-amber-400" />
                          {movie.vote_average.toFixed(1)}
                        </span>
                      )}
                      {movie.release_date && (
                        <span>{movie.release_date.slice(0, 4)}</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => playTrailer(movie.id, movie.title)}
                      className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded bg-white px-2.5 py-1.5 text-xs font-bold text-black transition hover:bg-zinc-200"
                    >
                      <Play className="h-3 w-3 fill-black" />
                      Trailer
                    </button>
                    <button
                      onClick={() => handleAdd(movie)}
                      disabled={isAdded}
                      className={`inline-flex min-h-[34px] items-center justify-center rounded px-2.5 py-1.5 text-xs font-semibold transition ${
                        isAdded
                          ? "bg-emerald-600/30 text-emerald-300"
                          : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                      }`}
                      aria-label="Add to watchlist"
                    >
                      {isAdded ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : initialQuery ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-12 text-center">
          <p className="text-base font-medium text-zinc-300">
            No movies found for “{initialQuery}”.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-12 text-center">
          <p className="text-base text-zinc-400">
            Type a movie name above to search TMDB.
          </p>
        </div>
      )}
    </main>
  );
}

export default function SearchPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <NavBar />
      <Suspense
        fallback={
          <div className="flex-1 pt-28 text-center text-zinc-400">
            Loading search...
          </div>
        }
      >
        <SearchContent />
      </Suspense>
      <Footer />
    </div>
  );
}
