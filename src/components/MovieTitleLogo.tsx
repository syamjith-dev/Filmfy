"use client";

import React, { useEffect, useRef, useState } from "react";
import { getTmdbLogoUrl } from "@/lib/constants";

const resolvedLogoCache = new Map<number, string | null>();
const inFlightRequests = new Map<number, Promise<string | null>>();

function isValidLogoPath(path: unknown): path is string {
  return typeof path === "string" && path.trim().length > 0;
}

export function seedLogoCache(logos: Record<number, string | null> | undefined) {
  if (!logos) return;
  for (const [idStr, path] of Object.entries(logos)) {
    const id = Number(idStr);
    if (id > 0 && isValidLogoPath(path) && !resolvedLogoCache.has(id)) {
      resolvedLogoCache.set(id, path);
    }
  }
}

async function fetchOfficialLogo(
  movieId: number,
  language?: string
): Promise<string | null> {
  if (resolvedLogoCache.has(movieId)) {
    return resolvedLogoCache.get(movieId) ?? null;
  }

  const pending = inFlightRequests.get(movieId);
  if (pending) return pending;

  const promise = (async () => {
    try {
      const langParam = language
        ? `?include_image_language=${encodeURIComponent(language)}`
        : "";
      const res = await fetch(
        `/api/tmdb/movie/${movieId}/images${langParam}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) {
        return null;
      }
      const data: { logoPath?: string | null } = await res.json();
      const logoPath = isValidLogoPath(data.logoPath) ? data.logoPath : null;
      resolvedLogoCache.set(movieId, logoPath);
      return logoPath;
    } catch {
      return null;
    } finally {
      inFlightRequests.delete(movieId);
    }
  })();

  inFlightRequests.set(movieId, promise);
  return promise;
}

interface MovieTitleLogoProps {
  movieId: number;
  title: string;
  language?: string;
  initialLogo?: string | null;
  size?: "compact" | "card" | "list" | "modal" | "hero";
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<MovieTitleLogoProps["size"]>,
  { img: string; text: string }
> = {
  compact: {
    img: "h-auto max-h-6 w-auto max-w-[92%] object-contain object-left drop-shadow-md",
    text: "line-clamp-1 text-[11px] font-bold text-white",
  },
  card: {
    img: "h-auto max-h-7 w-auto max-w-[92%] object-contain object-left drop-shadow-md sm:max-h-8",
    text: "line-clamp-1 text-xs font-bold text-white sm:text-sm",
  },
  list: {
    img: "h-auto max-h-10 w-auto max-w-[210px] object-contain object-left drop-shadow-md sm:max-h-12 sm:max-w-[240px]",
    text: "line-clamp-1 text-lg font-bold text-white",
  },
  modal: {
    img: "h-auto max-h-16 w-auto max-w-60 object-contain object-left drop-shadow-lg",
    text: "text-2xl font-black text-white sm:text-3xl",
  },
  hero: {
    img: "block h-auto max-h-20 w-auto max-w-[min(85vw,320px)] object-contain object-left drop-shadow-2xl sm:max-h-28 sm:max-w-sm",
    text: "text-3xl font-black tracking-tight text-white sm:text-5xl",
  },
};

export default function MovieTitleLogo({
  movieId,
  title,
  language,
  initialLogo,
  size = "card",
  className = "",
}: MovieTitleLogoProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  if (initialLogo && !resolvedLogoCache.has(movieId)) {
    resolvedLogoCache.set(movieId, initialLogo);
  }

  const [logoPath, setLogoPath] = useState<string | null>(() =>
    resolvedLogoCache.get(movieId) ?? initialLogo ?? null
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(() =>
    resolvedLogoCache.has(movieId)
  );

  useEffect(() => {
    setImgFailed(false);
    if (resolvedLogoCache.has(movieId)) {
      setLogoPath(resolvedLogoCache.get(movieId) ?? null);
      setShouldLoad(true);
      return;
    }
    setLogoPath(null);
  }, [movieId]);

  useEffect(() => {
    if (shouldLoad || resolvedLogoCache.has(movieId)) return;
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [movieId, shouldLoad]);

  useEffect(() => {
    if (!shouldLoad) return;
    if (resolvedLogoCache.has(movieId)) {
      setLogoPath(resolvedLogoCache.get(movieId) ?? null);
      return;
    }

    let cancelled = false;
    fetchOfficialLogo(movieId, language).then((path) => {
      if (!cancelled) {
        setLogoPath(path);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [movieId, language, shouldLoad]);

  const styles = SIZE_CLASSES[size];

  return (
    <div ref={containerRef} className={className}>
      {logoPath && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={getTmdbLogoUrl(logoPath)}
          alt={title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={styles.img}
        />
      ) : (
        <span className={styles.text}>{title}</span>
      )}
    </div>
  );
}
