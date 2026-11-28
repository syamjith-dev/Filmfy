import dns from "node:dns";
import {
  CountryWatchProviders,
  Movie,
  MovieCredits,
  MovieFullDetails,
  MovieLogo,
  MovieVideo,
} from "@/types/movie";
import {
  getMDBListCategoryMovies,
  getMDBListTrailerVideos,
  searchMDBListMovies,
} from "@/lib/mdblist";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore in environments where dns.setDefaultResultOrder is unavailable
}

export const TMDB_BASE_URL = "https://api.themoviedb.org/3";
export const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w1280";
export const TMDB_POSTER_URL = "https://image.tmdb.org/t/p/w342";

const memoryCache = new Map<string, { data: unknown; expiresAt: number }>();
let tmdbCooldownUntil = 0;

function getApiKey(): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new Error("TMDB_API_KEY environment variable is not defined");
  }
  return key;
}

export class TMDBHttpError extends Error {
  status: number;
  constructor(status: number, statusText: string) {
    super(`TMDB API error: ${status} ${statusText}`);
    this.status = status;
  }
}

async function tmdbFetch<T>(path: string, revalidate = 300): Promise<T> {
  const cached = memoryCache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data as T;
  }

  if (Date.now() < tmdbCooldownUntil) {
    throw new Error("TMDB temporarily unreachable (cooldown active)");
  }

  const separator = path.includes("?") ? "&" : "?";
  const url = `${TMDB_BASE_URL}${path}${separator}api_key=${getApiKey()}`;

  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) {
      throw new TMDBHttpError(res.status, res.statusText);
    }

    const data = (await res.json()) as T;
    memoryCache.set(path, {
      data,
      expiresAt: Date.now() + revalidate * 1000,
    });
    return data;
  } catch (err) {
    if (!(err instanceof TMDBHttpError)) {
      tmdbCooldownUntil = Date.now() + 60_000;
    }
    throw err;
  }
}

function paramsToCategory(
  language?: string,
  genre?: string
): "trending" | "tamil" | "telugu" | "action" | "thriller" | "horror" {
  if (language === "ta" && !genre) return "tamil";
  if (language === "te" && !genre) return "telugu";
  if (genre === "28") return "action";
  if (genre === "53") return "thriller";
  if (genre === "27") return "horror";
  return "trending";
}

export async function discoverMovies(params: {
  language?: string;
  genre?: string;
  sortBy?: string;
  page?: number;
}): Promise<Movie[]> {
  try {
    const query = new URLSearchParams({
      with_original_language: params.language ?? "ml",
      sort_by: params.sortBy ?? "popularity.desc",
      page: String(params.page ?? 1),
    });
    if (params.genre) {
      query.set("with_genres", params.genre);
    }
    const data = await tmdbFetch<{ results: Movie[] }>(
      `/discover/movie?${query.toString()}`
    );
    return data.results ?? [];
  } catch {
    return getMDBListCategoryMovies(
      paramsToCategory(params.language, params.genre)
    );
  }
}

export async function getPopularMovies(page = 1): Promise<Movie[]> {
  try {
    const data = await tmdbFetch<{ results: Movie[] }>(
      `/movie/popular?language=en-US&page=${page}`
    );
    return data.results ?? [];
  } catch {
    return getMDBListCategoryMovies("popular");
  }
}

export async function searchMovies(
  queryText: string,
  page = 1
): Promise<Movie[]> {
  try {
    const query = new URLSearchParams({
      query: queryText,
      page: String(page),
      include_adult: "false",
    });
    const data = await tmdbFetch<{ results: Movie[] }>(
      `/search/movie?${query.toString()}`,
      60
    );
    return data.results ?? [];
  } catch {
    return searchMDBListMovies(queryText);
  }
}

export async function getMovieDetails(
  movieId: string | number
): Promise<Movie> {
  return tmdbFetch<Movie>(`/movie/${movieId}?language=en-US`, 600);
}

export async function getMovieFullDetails(
  movieId: string | number
): Promise<MovieFullDetails> {
  return tmdbFetch<MovieFullDetails>(
    `/movie/${movieId}?language=en-US&append_to_response=credits,videos,images,watch/providers,external_ids,similar`,
    600
  );
}

export async function getMovieCredits(
  movieId: string | number
): Promise<MovieCredits> {
  return tmdbFetch<MovieCredits>(`/movie/${movieId}/credits`, 600);
}

export async function getMovieWatchProviders(
  movieId: string | number,
  region = "IN"
): Promise<CountryWatchProviders | null> {
  try {
    const data = await tmdbFetch<{
      results?: Record<string, CountryWatchProviders>;
    }>(`/movie/${movieId}/watch/providers`, 600);
    return data.results?.[region] ?? null;
  } catch {
    return null;
  }
}

export async function getMovieExternalIds(
  movieId: string | number
): Promise<{ imdb_id?: string | null }> {
  try {
    return await tmdbFetch<{ imdb_id?: string | null }>(
      `/movie/${movieId}/external_ids`,
      600
    );
  } catch {
    return {};
  }
}

export async function getMovieVideos(
  movieId: string | number
): Promise<MovieVideo[]> {
  try {
    const data = await tmdbFetch<{ results: MovieVideo[] }>(
      `/movie/${movieId}/videos?language=en-US`,
      300
    );
    const videos = data.results ?? [];
    if (videos.length > 0) return videos;
  } catch {
    // Fall back to MDBList trailer below
  }
  return getMDBListTrailerVideos(movieId);
}

export function selectBestLogo(
  logos: MovieLogo[],
  originalLanguage?: string
): string | null {
  const validLogos = logos.filter(
    (l) => typeof l.file_path === "string" && l.file_path.trim().length > 0
  );

  if (validLogos.length === 0) return null;

  const byScoreDesc = (a: MovieLogo, b: MovieLogo) => {
    const aRaster = a.file_path.endsWith(".svg") ? 0 : 1;
    const bRaster = b.file_path.endsWith(".svg") ? 0 : 1;
    if (bRaster !== aRaster) return bRaster - aRaster;
    const voteDiff = (b.vote_average ?? 0) - (a.vote_average ?? 0);
    if (voteDiff !== 0) return voteDiff;
    return (b.width ?? 0) - (a.width ?? 0);
  };

  // 1. Prefer logos matching the movie's original language
  if (originalLanguage) {
    const originalLogos = validLogos
      .filter((l) => l.iso_639_1 === originalLanguage)
      .sort(byScoreDesc);
    if (originalLogos.length > 0) return originalLogos[0].file_path;
  }

  // 2. Support English logos
  if (originalLanguage !== "en") {
    const englishLogos = validLogos
      .filter((l) => l.iso_639_1 === "en")
      .sort(byScoreDesc);
    if (englishLogos.length > 0) return englishLogos[0].file_path;
  }

  // 3. Support language-neutral logos
  const neutralLogos = validLogos
    .filter((l) => l.iso_639_1 === null || l.iso_639_1 === "")
    .sort(byScoreDesc);
  if (neutralLogos.length > 0) return neutralLogos[0].file_path;

  return [...validLogos].sort(byScoreDesc)[0].file_path;
}

export async function fetchMovieLogoStrict(
  movieId: string | number,
  originalLanguage?: string
): Promise<string | null> {
  const langs = Array.from(
    new Set(
      [originalLanguage, "en", "null"].filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      )
    )
  );
  const data = await tmdbFetch<{ logos?: MovieLogo[] }>(
    `/movie/${movieId}/images?include_image_language=${encodeURIComponent(
      langs.join(",")
    )}`,
    600
  );
  return selectBestLogo(data.logos ?? [], originalLanguage);
}

export async function getMovieLogo(
  movieId: string | number,
  originalLanguage?: string
): Promise<string | null> {
  try {
    return await fetchMovieLogoStrict(movieId, originalLanguage);
  } catch {
    return null;
  }
}

export async function getSimilarMovies(
  movieId: string | number
): Promise<Movie[]> {
  try {
    const data = await tmdbFetch<{ results: Movie[] }>(
      `/movie/${movieId}/similar?language=en-US&page=1`,
      600
    );
    return data.results ?? [];
  } catch {
    return [];
  }
}

export const MOVIE_CATEGORIES = [
  { id: "trending", title: "Trending Now", genre: undefined },
  { id: "action", title: "Top Rated Action", genre: "28" },
  { id: "thriller", title: "Thriller Collection", genre: "53" },
  { id: "horror", title: "Horror Nights", genre: "27" },
] as const;
