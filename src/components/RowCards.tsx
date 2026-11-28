"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Plus,
  Star,
  X,
} from "lucide-react";
import { Movie } from "@/types/movie";
import {
  getTmdbLogoUrl,
  TMDB_BACKDROP_URL,
  TMDB_POSTER_URL,
} from "@/lib/constants";
import { usePlayer } from "@/context/PlayerContext";
import { useAuth } from "@/context/AuthContext";
import MovieTitleLogo from "@/components/MovieTitleLogo";

interface RowCardsProps {
  title: string;
  movies: Movie[];
}

export default function RowCards({ title, movies }: RowCardsProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const { playTrailer, showToast } = usePlayer();
  const { user, watchlistIds, addToWatchlist } = useAuth();

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [failedPosters, setFailedPosters] = useState<Set<number>>(
    () => new Set()
  );

  useEffect(() => {
    if (!selectedMovie?.id) {
      setLogoPath(null);
      return;
    }

    let cancelled = false;
    setLogoPath(null);

    const langParam = selectedMovie.original_language
      ? `?include_image_language=${encodeURIComponent(
          selectedMovie.original_language
        )}`
      : "";
    fetch(`/api/tmdb/movie/${selectedMovie.id}/images${langParam}`)
      .then((res) => res.json())
      .then((data: { logoPath?: string | null }) => {
        if (!cancelled) setLogoPath(data.logoPath ?? null);
      })
      .catch(() => {
        if (!cancelled) setLogoPath(null);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMovie?.id]);

  useEffect(() => {
    if (!selectedMovie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedMovie(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedMovie]);

  const scrollRow = (direction: "left" | "right") => {
    if (!rowRef.current) return;
    const offset = direction === "left" ? -520 : 520;
    rowRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const handlePlay = (movie: Movie) => {
    if (!user) {
      showToast("Please login first!", "info");
      return;
    }
    playTrailer(movie.id, movie.title);
  };

  const handleAddWatchlist = async (movie: Movie) => {
    if (adding) return;
    setAdding(true);
    const result = await addToWatchlist(movie);
    setAdding(false);
    showToast(result.message, result.ok ? "success" : "error");
  };

  if (!movies || movies.length === 0) return null;

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight text-white sm:text-xl">
            {title}
          </h2>
          <div className="hidden items-center gap-2 sm:flex">
            <button
              onClick={() => scrollRow("left")}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-zinc-300 ring-1 ring-zinc-800 transition hover:bg-zinc-800 hover:text-white"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollRow("right")}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-zinc-300 ring-1 ring-zinc-800 transition hover:bg-zinc-800 hover:text-white"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={rowRef}
          className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 py-2 sm:gap-4"
        >
          {movies.map((movie) => {
            const hasPoster =
              Boolean(movie.poster_path) && !failedPosters.has(movie.id);
            const hasRating =
              typeof movie.vote_average === "number" && movie.vote_average > 0;

            return (
              <Link
                key={movie.id}
                href={`/movie/${movie.id}`}
                className="group relative aspect-2/3 w-32 shrink-0 overflow-hidden rounded-xl bg-zinc-900 text-left ring-1 ring-white/5 transition-all duration-300 hover:z-10 hover:scale-[1.04] hover:ring-2 hover:ring-zinc-400/60 sm:w-40 md:w-44"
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
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center bg-zinc-900 p-3 text-center">
                    <span className="line-clamp-3 text-xs font-semibold text-zinc-300">
                      {movie.title}
                    </span>
                  </div>
                )}

                <div className="absolute right-2 top-2 z-10 flex gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handlePlay(movie);
                    }}
                    aria-label={`Play trailer for ${movie.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/80 text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-brand"
                  >
                    <Play className="h-3.5 w-3.5 fill-white pl-0.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedMovie(movie);
                    }}
                    aria-label={`Quick info for ${movie.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/80 text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-zinc-700"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end bg-linear-to-t from-black/95 via-black/70 to-transparent p-2.5 opacity-100 transition-opacity duration-200 sm:p-3">
                  <MovieTitleLogo
                    movieId={movie.id}
                    title={movie.title}
                    language={movie.original_language}
                    size="card"
                  />
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-300">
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
              </Link>
            );
          })}
        </div>
      </section>

      {/* Movie Detail Quick Modal */}
      {selectedMovie && (
        <div
          className="fixed inset-0 z-80 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4"
          onClick={() => setSelectedMovie(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedMovie(null)}
              className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-zinc-200 backdrop-blur transition hover:bg-brand hover:text-white sm:right-4 sm:top-4"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative h-44 w-full bg-zinc-900 sm:h-64">
              {(selectedMovie.backdrop_path || selectedMovie.poster_path) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${TMDB_BACKDROP_URL}${
                    selectedMovie.backdrop_path || selectedMovie.poster_path
                  }`}
                  alt={selectedMovie.title}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/30 to-transparent" />
            </div>

            <div className="-mt-12 relative z-10 space-y-4 px-6 pb-6">
              {logoPath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getTmdbLogoUrl(logoPath)}
                  alt={selectedMovie.title}
                  className="max-h-16 w-auto max-w-60 object-contain drop-shadow-lg"
                />
              ) : (
                <h3 className="text-2xl font-black text-white sm:text-3xl">
                  {selectedMovie.title}
                </h3>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-300 sm:text-sm">
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {selectedMovie.vote_average?.toFixed(1) ?? "N/A"}
                </span>
                {selectedMovie.release_date && (
                  <span>{selectedMovie.release_date}</span>
                )}
                <span className="rounded border border-zinc-700 px-2 py-0.5 text-xs uppercase">
                  {selectedMovie.original_language === "ml"
                    ? "Malayalam"
                    : selectedMovie.original_language}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-zinc-300">
                {selectedMovie.overview || "No overview available."}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => handlePlay(selectedMovie)}
                  className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200"
                >
                  <Play className="h-4 w-4 fill-black" />
                  Watch Now
                </button>

                <button
                  onClick={() => handleAddWatchlist(selectedMovie)}
                  disabled={
                    watchlistIds.includes(selectedMovie.id) || adding
                  }
                  className={`inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition ${
                    watchlistIds.includes(selectedMovie.id)
                      ? "bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/50"
                      : "bg-zinc-800 text-white hover:bg-zinc-700"
                  }`}
                >
                  {watchlistIds.includes(selectedMovie.id) ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add to List
                    </>
                  )}
                </button>

                <Link
                  href={`/movie/${selectedMovie.id}`}
                  onClick={() => setSelectedMovie(null)}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
                >
                  <Info className="h-4 w-4" />
                  Full Page
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
