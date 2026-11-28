
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Plus,
  Star,
} from "lucide-react";
import { Movie } from "@/types/movie";
import {
  getTmdbLogoUrl,
  TMDB_BACKDROP_URL,
  TMDB_POSTER_URL,
} from "@/lib/constants";
import { usePlayer } from "@/context/PlayerContext";
import { useAuth } from "@/context/AuthContext";
import MovieTitleLogo, { seedLogoCache } from "@/components/MovieTitleLogo";

interface BannerProps {
  initialMovies: Movie[];
  initialHero: Movie | null;
  initialLogo: string | null;
  initialLogos?: Record<number, string | null>;
  title?: string;
}

const SLIDE_INTERVAL = 14000;
const FADE_DURATION = 1600;

const buildImageUrl = (base: string, path: string) => {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const baseUrl = base.replace(/\/+$/, "");
  const imagePath = path.replace(/^\/+/, "");

  return `${baseUrl}/${imagePath}`;
};

const getBackdropUrl = (path: string) => buildImageUrl(TMDB_BACKDROP_URL, path);

export default function Banner({
  initialMovies,
  initialHero,
  initialLogo,
  initialLogos,
  title = "Trending Now",
}: BannerProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  const { playTrailer, showToast } = usePlayer();
  const { watchlistIds, addToWatchlist } = useAuth();

  const [heroMovie, setHeroMovie] = useState<Movie | null>(
    initialHero ?? initialMovies[0] ?? null
  );

  const [logoState, setLogoState] = useState<{
    movieId: number | null;
    path: string | null;
    status: "loading" | "loaded" | "empty" | "error";
  }>(() => {
    if (!initialHero) {
      return { movieId: null, path: null, status: "empty" };
    }
    return {
      movieId: initialHero.id,
      path: initialLogo,
      status: initialLogo ? "loaded" : "loading",
    };
  });

  const logoCacheRef = useRef<Map<number, string | null>>(new Map());
  if (initialLogos) {
    seedLogoCache(initialLogos);
    for (const [idStr, path] of Object.entries(initialLogos)) {
      const id = Number(idStr);
      if (path && !logoCacheRef.current.has(id)) {
        logoCacheRef.current.set(id, path);
      }
    }
  }
  if (initialHero && initialLogo && !logoCacheRef.current.has(initialHero.id)) {
    logoCacheRef.current.set(initialHero.id, initialLogo);
  }

  const [failedLogoIds, setFailedLogoIds] = useState<Set<number>>(
    () => new Set()
  );
  const [adding, setAdding] = useState(false);
  const [sliderResetTick, setSliderResetTick] = useState(0);
  const isPausedRef = useRef(false);

  // Background slider states
  const initialBackdrop = heroMovie?.backdrop_path
    ? getBackdropUrl(heroMovie.backdrop_path)
    : null;

  const [currentBackdrop, setCurrentBackdrop] = useState<string | null>(
    initialBackdrop
  );

  const [nextBackdrop, setNextBackdrop] = useState<string | null>(null);
  const [isFading, setIsFading] = useState(false);

  const displayedBackdropRef = useRef<string | null>(initialBackdrop);
  const transitionIdRef = useRef(0);

  const fadeFrameRef = useRef<number | null>(null);
  const fadeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Movies with backdrops
  const heroMovies = useMemo(
    () => initialMovies.filter((movie) => movie.backdrop_path),
    [initialMovies]
  );

  // ==========================================
  // AUTOMATIC MOVIE SLIDER
  // ==========================================

  useEffect(() => {
    if (heroMovies.length < 2) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible" || isPausedRef.current) return;

      setHeroMovie((current) => {
        const currentIndex = heroMovies.findIndex(
          (movie) => movie.id === current?.id
        );

        const nextIndex =
          currentIndex === -1
            ? 0
            : (currentIndex + 1) % heroMovies.length;

        return heroMovies[nextIndex];
      });
    }, SLIDE_INTERVAL);

    return () => window.clearInterval(interval);
  }, [heroMovies, sliderResetTick]);

  // ==========================================
  // SMOOTH BACKGROUND CROSSFADE
  // ==========================================

  useEffect(() => {
    if (!heroMovie?.backdrop_path) return;

    const imageUrl = getBackdropUrl(heroMovie.backdrop_path);

    if (displayedBackdropRef.current === imageUrl) return;

    const transitionId = ++transitionIdRef.current;

    if (fadeFrameRef.current !== null) {
      cancelAnimationFrame(fadeFrameRef.current);
    }

    if (fadeTimeoutRef.current !== null) {
      clearTimeout(fadeTimeoutRef.current);
    }

    const image = new window.Image();

    image.decoding = "async";

    image.onload = () => {
      if (transitionId !== transitionIdRef.current) return;

      setNextBackdrop(imageUrl);
      setIsFading(false);

      fadeFrameRef.current = requestAnimationFrame(() => {
        if (transitionId !== transitionIdRef.current) return;

        setIsFading(true);

        fadeTimeoutRef.current = setTimeout(() => {
          if (transitionId !== transitionIdRef.current) return;

          displayedBackdropRef.current = imageUrl;

          setCurrentBackdrop(imageUrl);
          setNextBackdrop(null);
          setIsFading(false);
        }, FADE_DURATION);
      });
    };

    image.onerror = () => {
      if (transitionId !== transitionIdRef.current) return;
      console.error("Unable to load hero backdrop:", imageUrl);
    };

    image.src = imageUrl;

    return () => {
      transitionIdRef.current++;

      if (fadeFrameRef.current !== null) {
        cancelAnimationFrame(fadeFrameRef.current);
      }

      if (fadeTimeoutRef.current !== null) {
        clearTimeout(fadeTimeoutRef.current);
      }

      image.onload = null;
      image.onerror = null;
    };
  }, [heroMovie?.backdrop_path]);

  // ==========================================
  // FETCH MOVIE LOGO
  // ==========================================

  useEffect(() => {
    const movieId = heroMovie?.id;
    if (!movieId) return;

    // 1. Use the server-provided logo for the initial movie when available.
    if (movieId === initialHero?.id && initialLogo) {
      logoCacheRef.current.set(movieId, initialLogo);
      setLogoState({
        movieId,
        path: initialLogo,
        status: "loaded",
      });
      return;
    }

    // 2. Return cached logo immediately to avoid duplicate API requests and flicker.
    if (logoCacheRef.current.has(movieId)) {
      const cachedPath = logoCacheRef.current.get(movieId) ?? null;
      setLogoState({
        movieId,
        path: cachedPath,
        status: cachedPath ? "loaded" : "empty",
      });
      return;
    }

    // 3. Clear previous movie's logo immediately while loading the new one.
    setLogoState({
      movieId,
      path: null,
      status: "loading",
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
      setLogoState((prev) =>
        prev.movieId === movieId && prev.status === "loading"
          ? { movieId, path: null, status: "error" }
          : prev
      );
    }, 3500);

    const fetchLogo = async () => {
      try {
        const langParam = heroMovie.original_language
          ? `?include_image_language=${encodeURIComponent(
              heroMovie.original_language
            )}`
          : "";
        const response = await fetch(
          `/api/tmdb/movie/${movieId}/images${langParam}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`Logo request failed (${response.status})`);
        }

        const data: { logoPath?: string | null } = await response.json();
        if (controller.signal.aborted) return;

        const resolvedPath = data.logoPath ?? null;
        logoCacheRef.current.set(movieId, resolvedPath);

        setLogoState({
          movieId,
          path: resolvedPath,
          status: resolvedPath ? "loaded" : "empty",
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Movie logo error:", error);
        if (!controller.signal.aborted) {
          setLogoState({
            movieId,
            path: null,
            status: "error",
          });
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    fetchLogo();

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [heroMovie?.id, heroMovie?.original_language, initialHero?.id, initialLogo]);

  // Only show a logo belonging to the active movie that has not failed to load.
  const cachedLogo =
    heroMovie?.id && logoCacheRef.current.has(heroMovie.id)
      ? logoCacheRef.current.get(heroMovie.id) ?? null
      : undefined;
  const isCurrentLogoState = logoState.movieId === heroMovie?.id;
  const resolvedLogoPath =
    cachedLogo !== undefined
      ? cachedLogo
      : isCurrentLogoState && logoState.status === "loaded"
      ? logoState.path
      : null;
  const activeLogo =
    resolvedLogoPath && heroMovie?.id && !failedLogoIds.has(heroMovie.id)
      ? resolvedLogoPath
      : null;
  const isLogoLoading =
    cachedLogo === undefined &&
    (!isCurrentLogoState || logoState.status === "loading");

  // ==========================================
  // WATCH TRAILER
  // ==========================================

  const handleWatchNow = () => {
    if (!heroMovie) return;

    playTrailer(heroMovie.id, heroMovie.title);
  };

  // ==========================================
  // ADD TO WATCHLIST
  // ==========================================

  const isAdded = heroMovie
    ? watchlistIds.includes(heroMovie.id)
    : false;

  const handleAddWatchlist = async () => {
    if (!heroMovie || adding || isAdded) return;

    setAdding(true);

    try {
      const result = await addToWatchlist(heroMovie);

      showToast(
        result.message,
        result.ok ? "success" : "error"
      );
    } finally {
      setAdding(false);
    }
  };

  // ==========================================
  // CAROUSEL CONTROLS
  // ==========================================

  const scrollRow = (direction: "left" | "right") => {
    if (!rowRef.current) return;

    const offset = direction === "left" ? -640 : 640;

    rowRef.current.scrollBy({
      left: offset,
      behavior: "smooth",
    });
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section
      className="relative w-full overflow-hidden bg-neutral-950 pt-2"
      onMouseEnter={() => {
        isPausedRef.current = true;
      }}
      onMouseLeave={() => {
        isPausedRef.current = false;
      }}
    >
      <div className="relative min-h-[76vh] w-full sm:min-h-[84vh]">

        {/* CURRENT BACKGROUND */}
        {currentBackdrop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentBackdrop}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}

        {/* NEXT BACKGROUND */}
        {nextBackdrop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={nextBackdrop}
            src={nextBackdrop}
            alt=""
            aria-hidden="true"
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity ease-in-out ${
              isFading ? "opacity-100" : "opacity-0"
            }`}
            style={{
              transitionDuration: `${FADE_DURATION}ms`,
              willChange: "opacity",
            }}
          />
        )}

        {/* CINEMATIC OVERLAY */}
        <div className="absolute inset-0 bg-linear-to-r from-neutral-950 via-neutral-950/40 to-transparent" />

        <div className="absolute inset-0 bg-linear-to-t from-neutral-950 via-neutral-950/30 to-black/40" />

        <div className="absolute inset-0 bg-black/10" />

        {/* HERO CONTENT */}
        <div className="relative z-10 mx-auto flex min-h-[56vh] max-w-7xl flex-col justify-end px-4 pb-8 pt-24 sm:px-6 lg:px-8">
          {heroMovie ? (
            <div
              key={heroMovie.id}
              className="hero-content max-w-2xl space-y-5"
            >
              {/* MOVIE LOGO / TITLE */}
              <div className="flex min-h-20 max-w-full items-end sm:min-h-28">
                {activeLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${heroMovie.id}-${activeLogo}`}
                    src={getTmdbLogoUrl(activeLogo)}
                    alt={heroMovie.title}
                    onError={() =>
                      setFailedLogoIds((prev) => {
                        const next = new Set(prev);
                        next.add(heroMovie.id);
                        return next;
                      })
                    }
                    className="block h-auto max-h-24 w-auto max-w-[min(85vw,420px)] object-contain object-left drop-shadow-2xl sm:max-h-32 sm:max-w-120 lg:max-h-36"
                  />
                ) : isLogoLoading ? (
                  <div
                    className="h-12 w-48 animate-pulse rounded-md bg-white/10 sm:h-16 sm:w-64"
                    aria-label={heroMovie.title}
                  />
                ) : (
                  <h1 className="max-w-full text-3xl font-black leading-tight tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
                    {heroMovie.title}
                  </h1>
                )}
              </div>

              {/* MOVIE DETAILS */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-200 sm:text-sm">
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-amber-300 ring-1 ring-amber-500/30">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {heroMovie.vote_average?.toFixed(1) ?? "N/A"}
                </span>

                {heroMovie.release_date && (
                  <span className="text-zinc-300">
                    {heroMovie.release_date.slice(0, 4)}
                  </span>
                )}

                <span className="rounded border border-zinc-600/80 px-2 py-0.5 text-xs uppercase text-zinc-300">
                  {heroMovie.original_language === "ml"
                    ? "Malayalam"
                    : heroMovie.original_language}
                </span>
              </div>

              {/* DESCRIPTION */}
              <p className="line-clamp-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                {heroMovie.overview}
              </p>

              {/* ACTION BUTTONS */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={handleWatchNow}
                  className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-bold text-black shadow-lg transition hover:bg-red-500 hover:text-white sm:px-6"
                >
                  <Play className="h-4 w-4" />
                  Watch Trailer
                </button>

                <button
                  onClick={handleAddWatchlist}
                  disabled={isAdded || adding}
                  className={`inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold backdrop-blur-md transition ${
                    isAdded
                      ? "bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/50"
                      : "bg-zinc-700/70 text-white hover:bg-zinc-600/80 disabled:opacity-60"
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      {adding ? "Adding..." : "My List"}
                    </>
                  )}
                </button>

                <Link
                  href={`/movie/${heroMovie.id}`}
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-900/80 px-4 py-2.5 text-sm font-medium text-zinc-200 ring-1 ring-zinc-700 transition hover:bg-zinc-800 hover:text-white"
                >
                  <Info className="h-4 w-4" />
                  Details
                </Link>
              </div>
            </div>
          ) : (
            <div className="max-w-xl rounded-xl border border-zinc-800 bg-zinc-900/80 p-6 backdrop-blur-md">
              <h1 className="text-xl font-bold text-white sm:text-2xl">
                Unable to load movies from TMDB
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                The TMDB API request timed out or could not be reached on your
                current network/DNS. Check your connection and try again.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex items-center rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* TRENDING CAROUSEL */}
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              {title}
            </h2>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                onClick={() => scrollRow("left")}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/80 text-zinc-300 ring-1 ring-zinc-700 transition hover:bg-zinc-800 hover:text-white"
                aria-label="Scroll trending left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                onClick={() => scrollRow("right")}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/80 text-zinc-300 ring-1 ring-zinc-700 transition hover:bg-zinc-800 hover:text-white"
                aria-label="Scroll trending right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* POSTERS */}
          <div
            ref={rowRef}
            className="no-scrollbar flex gap-3 overflow-x-auto px-2 py-2 sm:gap-4"
          >
            {initialMovies.map((movie) => {
              const active = heroMovie?.id === movie.id;
              const hasRating =
                typeof movie.vote_average === "number" &&
                movie.vote_average > 0;

              return (
                <button
                  key={movie.id}
                  onClick={() => {
                    setHeroMovie(movie);
                    setSliderResetTick((t) => t + 1);
                  }}
                  aria-label={`Show ${movie.title}`}
                  aria-pressed={active}
                  className={`group relative aspect-2/3 w-28 shrink-0 overflow-hidden rounded-lg bg-zinc-900 text-left transition-all duration-300 sm:w-36 ${
                    active
                      ? "scale-[1.03] ring-2 ring-zinc-300"
                      : "opacity-85 hover:scale-105 hover:opacity-100"
                  }`}
                >
                  {movie.poster_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${TMDB_POSTER_URL}${movie.poster_path}`}
                      alt={movie.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-2 text-center text-xs text-zinc-400">
                      {movie.title}
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end bg-linear-to-t from-black/95 via-black/60 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
                    <MovieTitleLogo
                      movieId={movie.id}
                      title={movie.title}
                      language={movie.original_language}
                      initialLogo={initialLogos?.[movie.id]}
                      size="compact"
                    />
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-zinc-300">
                      {hasRating && (
                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                          <Star className="h-2.5 w-2.5 fill-amber-400" />
                          {movie.vote_average.toFixed(1)}
                        </span>
                      )}
                      {movie.release_date && (
                        <span>{movie.release_date.slice(0, 4)}</span>
                      )}
                    </div>
                  </div>

                  {active && (
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-brand" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ANIMATIONS */}
      <style jsx>{`
        @keyframes heroFade {
          from {
            opacity: 0;
            transform: translateY(18px);
            filter: blur(4px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        .hero-content {
          animation: heroFade 0.8s ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-content {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
