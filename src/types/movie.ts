export interface Genre {
  id: number;
  name: string;
}

export interface ProductionCompany {
  id: number;
  name: string;
  logo_path?: string | null;
  origin_country?: string;
}

export interface ProductionCountry {
  iso_3166_1: string;
  name: string;
}

export interface SpokenLanguage {
  english_name?: string;
  iso_639_1: string;
  name: string;
}

export interface Movie {
  id: number;
  title: string;
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count?: number;
  release_date?: string;
  original_language: string;
  genre_ids?: number[];
  genres?: Genre[];
  runtime?: number;
  tagline?: string;
  popularity?: number;
  budget?: number;
  revenue?: number;
  imdb_id?: string | null;
  status?: string;
  production_companies?: ProductionCompany[];
  production_countries?: ProductionCountry[];
  spoken_languages?: SpokenLanguage[];
}

export interface MovieVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
}

export interface MovieLogo {
  file_path: string;
  iso_639_1: string | null;
  aspect_ratio?: number;
  width?: number;
  height?: number;
  vote_average?: number;
  vote_count?: number;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path: string | null;
  order?: number;
  known_for_department?: string;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface MovieCredits {
  cast: CastMember[];
  crew: CrewMember[];
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface CountryWatchProviders {
  link?: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
  free?: WatchProvider[];
  ads?: WatchProvider[];
}

export interface MovieFullDetails extends Movie {
  credits?: MovieCredits;
  videos?: { results: MovieVideo[] };
  images?: { logos: MovieLogo[] };
  "watch/providers"?: { results?: Record<string, CountryWatchProviders> };
  external_ids?: { imdb_id?: string | null };
  similar?: { results: Movie[] };
}

export interface MDBListRating {
  source: string;
  value: number | null;
  score: number | null;
  votes: number | null;
  url?: string | null;
}

export interface MDBListProvider {
  id: number;
  name: string;
}

export interface MDBListMovieData {
  title?: string;
  year?: number;
  released?: string;
  description?: string;
  tagline?: string;
  runtime?: number;
  budget?: number;
  revenue?: number;
  country?: string;
  certification?: string;
  awards?: string;
  score?: number | null;
  ids?: {
    imdb?: string | null;
    trakt?: number | null;
    tmdb?: number | null;
  };
  ratings?: MDBListRating[];
  streams?: MDBListProvider[];
  watch_providers?: MDBListProvider[];
  production_companies?: MDBListProvider[];
  genres?: Array<{ id: number; title: string }>;
  language?: string;
  spoken_language?: string;
  trailer?: string | null;
  poster?: string | null;
  backdrop?: string | null;
}

export interface WatchlistItem {
  _id?: string;
  userId?: string;
  movieId: number;
  title: string;
  poster: string | null;
  backdrop: string | null;
  vote_average: number;
  original_language: string;
  overview: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}
