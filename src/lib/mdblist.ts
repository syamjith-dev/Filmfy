import {
  MDBListMovieData,
  MDBListRating,
  Movie,
  MovieVideo,
} from "@/types/movie";

const MDBLIST_BASE_URL = "https://api.mdblist.com";

const mdblistCache = new Map<
  string,
  { data: MDBListMovieData | null; expiresAt: number }
>();

const categoryCache = new Map<
  string,
  { movies: Movie[]; expiresAt: number }
>();

export interface ParsedMDBListRatings {
  imdb?: { value: number; votes: number | null };
  rottenTomatoesCritic?: { value: number; votes: number | null };
  rottenTomatoesAudience?: { value: number; votes: number | null };
  metacritic?: { value: number; votes: number | null };
  letterboxd?: { value: number; votes: number | null };
  trakt?: { value: number; votes: number | null };
  tmdb?: { value: number; votes: number | null };
}

function isValidRatingValue(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function findRating(
  ratings: MDBListRating[] | undefined,
  source: string
): { value: number; votes: number | null } | undefined {
  if (!Array.isArray(ratings)) return undefined;
  const entry = ratings.find((r) => r.source === source);
  if (!entry || !isValidRatingValue(entry.value)) return undefined;
  return {
    value: entry.value,
    votes: typeof entry.votes === "number" ? entry.votes : null,
  };
}

export function extractMDBListRatings(
  data: MDBListMovieData | null
): ParsedMDBListRatings {
  if (!data?.ratings) return {};
  return {
    imdb: findRating(data.ratings, "imdb"),
    rottenTomatoesCritic: findRating(data.ratings, "tomatoes"),
    rottenTomatoesAudience: findRating(data.ratings, "popcorn"),
    metacritic: findRating(data.ratings, "metacritic"),
    letterboxd: findRating(data.ratings, "letterboxd"),
    trakt: findRating(data.ratings, "trakt"),
    tmdb: findRating(data.ratings, "tmdb"),
  };
}

export function extractTmdbImagePath(
  url: string | null | undefined
): string | null {
  if (!url || typeof url !== "string") return null;
  const tmdbMatch = url.match(/https?:\/\/image\.tmdb\.org\/t\/p\/[^/]+(\/.+)$/);
  if (tmdbMatch) return tmdbMatch[1];
  if (url.startsWith("/")) return url;
  return url;
}

export function extractYouTubeKey(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : null;
}

export function mapMDBListToMovie(
  item: MDBListMovieData & {
    id?: number;
    language?: string;
    spoken_language?: string;
  }
): Movie | null {
  const tmdbId = item.ids?.tmdb ?? item.id;
  if (typeof tmdbId !== "number" || tmdbId <= 0) return null;

  const ratings = extractMDBListRatings(item);
  const voteAverage = ratings.tmdb
    ? Number((ratings.tmdb.value / 10).toFixed(1))
    : ratings.imdb
    ? Number(ratings.imdb.value.toFixed(1))
    : 0;

  return {
    id: tmdbId,
    title: item.title || "Untitled",
    overview: item.description || "",
    poster_path: extractTmdbImagePath(item.poster),
    backdrop_path: extractTmdbImagePath(item.backdrop),
    vote_average: voteAverage,
    vote_count: ratings.tmdb?.votes ?? ratings.imdb?.votes ?? undefined,
    release_date: item.released,
    original_language: item.language || item.spoken_language || "en",
    runtime: item.runtime,
    tagline: item.tagline,
    budget: item.budget,
    revenue: item.revenue,
    imdb_id: item.ids?.imdb ?? null,
  };
}

export async function getMDBListMovie(
  tmdbId: string | number
): Promise<MDBListMovieData | null> {
  const apiKey = process.env.MDBLIST_API_KEY;
  if (!apiKey) {
    return null;
  }

  const key = String(tmdbId);
  const cached = mdblistCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const url = `${MDBLIST_BASE_URL}/tmdb/movie/${encodeURIComponent(
      key
    )}?apikey=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as MDBListMovieData & {
      response?: boolean;
      error?: string;
    };

    if (data.response === false || data.error) {
      return null;
    }

    mdblistCache.set(key, {
      data,
      expiresAt: Date.now() + 600 * 1000,
    });

    return data;
  } catch {
    return null;
  }
}

export async function getMDBListMoviesBatch(
  tmdbIds: number[]
): Promise<(MDBListMovieData & { id?: number; language?: string })[]> {
  const apiKey = process.env.MDBLIST_API_KEY;
  if (!apiKey || tmdbIds.length === 0) return [];

  const uniqueIds = Array.from(new Set(tmdbIds)).filter((id) => id > 0);
  const results: (MDBListMovieData & { id?: number; language?: string })[] = [];
  const missingIds: number[] = [];

  for (const id of uniqueIds) {
    const cached = mdblistCache.get(String(id));
    if (cached && cached.expiresAt > Date.now() && cached.data) {
      results.push(cached.data);
    } else {
      missingIds.push(id);
    }
  }

  if (missingIds.length === 0) {
    return results;
  }

  try {
    const res = await fetch(
      `${MDBLIST_BASE_URL}/tmdb/movie?apikey=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: missingIds }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) return results;

    const batch = (await res.json()) as (MDBListMovieData & {
      id?: number;
      language?: string;
    })[];

    if (Array.isArray(batch)) {
      for (const item of batch) {
        const tmdbId = item.ids?.tmdb ?? item.id;
        if (typeof tmdbId === "number" && tmdbId > 0) {
          mdblistCache.set(String(tmdbId), {
            data: item,
            expiresAt: Date.now() + 600 * 1000,
          });
        }
        results.push(item);
      }
    }
  } catch {
    // Return any cached items on transient failure
  }

  return results;
}

const MDBLIST_CATEGORY_LISTS: Record<
  string,
  { listId: number; sort: string; pinnedIds?: number[] }
> = {
  trending: {
    listId: 94279, // Malayalam recently released (2025-2026)
    sort: "added",
    pinnedIds: [1250502, 1533928, 1590718, 1544847], // I'm Game, Bachelor Party D'eux, Dhoomakethu, Pradhama Drishtiya Kuttakkar
  },
  popular: {
    listId: 88302, // Trending / Popular global movies (The Odyssey, etc.)
    sort: "rank",
  },
  tamil: {
    listId: 69746, // Tamil new releases (2025-2026)
    sort: "added",
  },
  telugu: {
    listId: 97977, // Telugu Latest OTT Releases (2025-2026)
    sort: "added",
  },
  action: {
    listId: 2407, // Action Movies (Top Rated)
    sort: "rank",
  },
  thriller: {
    listId: 6645, // Thriller Movies
    sort: "rank",
  },
  horror: {
    listId: 2410, // Horror Movies (Top Rated)
    sort: "rank",
  },
};

export async function getMDBListCategoryMovies(
  category: keyof typeof MDBLIST_CATEGORY_LISTS,
  limit = 16
): Promise<Movie[]> {
  const apiKey = process.env.MDBLIST_API_KEY;
  if (!apiKey) return [];

  const cacheKey = `${category}:${limit}`;
  const cached = categoryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.movies;
  }

  const config =
    MDBLIST_CATEGORY_LISTS[category] ?? MDBLIST_CATEGORY_LISTS.popular;

  try {
    const listRes = await fetch(
      `${MDBLIST_BASE_URL}/lists/${config.listId}/items?limit=${limit}&sort=${
        config.sort
      }&apikey=${encodeURIComponent(apiKey)}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!listRes.ok) return [];

    const listData = (await listRes.json()) as {
      movies?: Array<{ id?: number; ids?: { tmdb?: number } }>;
    };

    const listIds = (listData.movies ?? [])
      .map((m) => m.ids?.tmdb ?? m.id)
      .filter((id): id is number => typeof id === "number" && id > 0);

    const orderedIds = Array.from(
      new Set([...(config.pinnedIds ?? []), ...listIds])
    ).slice(0, limit);

    if (orderedIds.length === 0) return [];

    const hydrated = await getMDBListMoviesBatch(orderedIds);
    const byId = new Map<number, Movie>();

    for (const item of hydrated) {
      const mapped = mapMDBListToMovie(item);
      if (mapped) {
        byId.set(mapped.id, mapped);
      }
    }

    const movies = orderedIds
      .map((id) => byId.get(id))
      .filter((m): m is Movie => Boolean(m));

    if (movies.length > 0) {
      categoryCache.set(cacheKey, {
        movies,
        expiresAt: Date.now() + 600 * 1000,
      });
    }

    return movies;
  } catch {
    return [];
  }
}

export async function searchMDBListMovies(queryText: string): Promise<Movie[]> {
  const apiKey = process.env.MDBLIST_API_KEY;
  if (!apiKey || !queryText.trim()) return [];

  try {
    const res = await fetch(
      `${MDBLIST_BASE_URL}/search/movie?query=${encodeURIComponent(
        queryText.trim()
      )}&apikey=${encodeURIComponent(apiKey)}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) return [];

    const data = (await res.json()) as {
      search?: Array<{
        ids?: { tmdbid?: number | null };
      }>;
    };

    const tmdbIds = (data.search ?? [])
      .map((item) => item.ids?.tmdbid)
      .filter((id): id is number => typeof id === "number" && id > 0)
      .slice(0, 15);

    if (tmdbIds.length === 0) return [];

    const hydrated = await getMDBListMoviesBatch(tmdbIds);
    const byId = new Map<number, Movie>();
    for (const item of hydrated) {
      const mapped = mapMDBListToMovie(item);
      if (mapped) byId.set(mapped.id, mapped);
    }

    return tmdbIds
      .map((id) => byId.get(id))
      .filter((m): m is Movie => Boolean(m));
  } catch {
    return [];
  }
}

export async function getMDBListTrailerVideos(
  tmdbId: string | number
): Promise<MovieVideo[]> {
  const data = await getMDBListMovie(tmdbId);
  const key = extractYouTubeKey(data?.trailer);
  if (!key) return [];
  return [
    {
      id: `mdblist-${tmdbId}`,
      key,
      name: `${data?.title || "Movie"} — Official Trailer`,
      site: "YouTube",
      type: "Trailer",
      official: true,
    },
  ];
}
