export const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w1280";
export const TMDB_BACKDROP_URL = "https://image.tmdb.org/t/p/w1280";
export const TMDB_LOGO_URL = "https://image.tmdb.org/t/p/w500";
export const TMDB_POSTER_URL = "https://image.tmdb.org/t/p/w342";
export const TMDB_PROFILE_URL = "https://image.tmdb.org/t/p/w185";
export const TMDB_PROVIDER_LOGO_URL = "https://image.tmdb.org/t/p/w92";

export function getTmdbLogoUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (cleanPath.toLowerCase().endsWith(".svg")) {
    return `https://image.tmdb.org/t/p/original${cleanPath}`;
  }
  return `${TMDB_LOGO_URL}${cleanPath}`;
}
