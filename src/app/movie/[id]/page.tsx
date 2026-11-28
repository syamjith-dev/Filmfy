import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  Globe,
  Star,
  Tv,
  Users,
} from "lucide-react";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import RowCards from "@/components/RowCards";
import MovieDetailActions from "@/components/MovieDetailActions";
import MovieTrailersSection from "@/components/MovieTrailersSection";
import MovieTitleLogo from "@/components/MovieTitleLogo";
import {
  getTmdbLogoUrl,
  TMDB_BACKDROP_URL,
  TMDB_POSTER_URL,
  TMDB_PROFILE_URL,
  TMDB_PROVIDER_LOGO_URL,
} from "@/lib/constants";
import {
  getMovieDetails,
  getMovieFullDetails,
  selectBestLogo,
  TMDBHttpError,
} from "@/lib/tmdb";
import { extractMDBListRatings, getMDBListMovie } from "@/lib/mdblist";
import {
  CrewMember,
  Movie,
  MovieFullDetails,
  WatchProvider,
} from "@/types/movie";

interface MoviePageProps {
  params: Promise<{ id: string }>;
}

function formatCurrency(amount: number | undefined): string | null {
  if (typeof amount !== "number" || amount <= 0) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatVotes(votes: number | null): string | null {
  if (typeof votes !== "number" || votes <= 0) return null;
  if (votes >= 1_000_000) return `${(votes / 1_000_000).toFixed(1)}M votes`;
  if (votes >= 1_000) return `${(votes / 1_000).toFixed(1)}K votes`;
  return `${votes} votes`;
}

function extractYouTubeKey(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : null;
}

function groupCrewByRole(crew: CrewMember[]) {
  const pick = (jobs: string[]) => {
    const seen = new Set<string>();
    return crew
      .filter((member) => jobs.includes(member.job))
      .filter((member) => {
        if (seen.has(member.name)) return false;
        seen.add(member.name);
        return true;
      })
      .map((member) => member.name);
  };

  return [
    { label: "Director", names: pick(["Director"]) },
    {
      label: "Writers",
      names: pick(["Screenplay", "Writer", "Story", "Dialogue"]),
    },
    {
      label: "Producers",
      names: pick(["Producer", "Executive Producer"]),
    },
    {
      label: "Cinematography",
      names: pick(["Director of Photography", "Cinematography"]),
    },
    { label: "Editors", names: pick(["Editor"]) },
    {
      label: "Music Composer",
      names: pick(["Original Music Composer", "Music", "Composer"]),
    },
  ].filter((item) => item.names.length > 0);
}

export async function generateMetadata({
  params,
}: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return { title: "Movie Not Found" };
  }

  try {
    const movie = await getMovieDetails(id);
    const image = movie.backdrop_path
      ? `${TMDB_BACKDROP_URL}${movie.backdrop_path}`
      : movie.poster_path
      ? `${TMDB_POSTER_URL}${movie.poster_path}`
      : undefined;

    return {
      title: movie.title,
      description:
        movie.overview || `Watch the trailer for ${movie.title} on Filmfy.`,
      openGraph: {
        title: `${movie.title} | FilmFy`,
        description:
          movie.overview || `Watch the trailer for ${movie.title} on Filmfy.`,
        images: image ? [{ url: image }] : [],
      },
    };
  } catch {
    const mdblist = await getMDBListMovie(id);
    if (mdblist?.title) {
      return {
        title: mdblist.title,
        description:
          mdblist.description ||
          `Watch the trailer for ${mdblist.title} on Filmfy.`,
      };
    }
    return {
      title: "Movie Details",
      description: "Explore movie trailers and details on Filmfy.",
    };
  }
}

function ProviderGroup({
  label,
  providers,
}: {
  label: string;
  providers: WatchProvider[] | undefined;
}) {
  if (!providers || providers.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
        {label}
      </h3>
      <div className="flex flex-wrap gap-3">
        {providers.map((provider) => (
          <div
            key={provider.provider_id}
            className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2"
          >
            {provider.logo_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${TMDB_PROVIDER_LOGO_URL}${provider.logo_path}`}
                alt={provider.provider_name}
                className="h-7 w-7 rounded-md object-cover"
                loading="lazy"
              />
            )}
            <span className="text-xs font-medium text-zinc-100 sm:text-sm">
              {provider.provider_name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function MovieDetailPage({ params }: MoviePageProps) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    notFound();
  }

  let tmdbMovie: MovieFullDetails | null = null;
  let tmdbNotFound = false;

  const [tmdbResult, mdblistResult] = await Promise.allSettled([
    getMovieFullDetails(id),
    getMDBListMovie(id),
  ]);

  if (tmdbResult.status === "fulfilled") {
    tmdbMovie = tmdbResult.value;
  } else if (
    tmdbResult.reason instanceof TMDBHttpError &&
    tmdbResult.reason.status === 404
  ) {
    tmdbNotFound = true;
  }

  const mdblist =
    mdblistResult.status === "fulfilled" ? mdblistResult.value : null;

  if (tmdbNotFound && !mdblist) {
    notFound();
  }

  if (!tmdbMovie && !mdblist) {
    return (
      <div className="flex min-h-screen flex-col bg-surface">
        <NavBar />
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-28 text-center">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Unable to load movie details
          </h1>
          <p className="mt-3 text-sm text-zinc-400">
            TMDB could not be reached right now. Please check your internet or
            DNS connection and try again.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/movie/${id}`}
              className="rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Retry
            </Link>
            <Link
              href="/"
              className="rounded-md border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              Back to Home
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const movie: Movie = tmdbMovie ?? {
    id: Number(id),
    title: mdblist?.title || "Untitled",
    overview: mdblist?.description || "",
    poster_path: mdblist?.poster ?? null,
    backdrop_path: mdblist?.backdrop ?? null,
    vote_average: 0,
    release_date: mdblist?.released,
    original_language: mdblist?.language || mdblist?.spoken_language || "en",
    genres: mdblist?.genres?.map((g) => ({ id: g.id, name: g.title })),
    runtime: mdblist?.runtime,
    tagline: mdblist?.tagline,
    budget: mdblist?.budget,
    revenue: mdblist?.revenue,
    imdb_id: mdblist?.ids?.imdb ?? null,
  };

  const resolveBackdropSrc = () => {
    const path = movie.backdrop_path || movie.poster_path;
    if (!path) return null;
    return path.startsWith("http") ? path : `${TMDB_BACKDROP_URL}${path}`;
  };

  const resolvePosterSrc = () => {
    const path = movie.poster_path;
    if (!path) return null;
    return path.startsWith("http") ? path : `${TMDB_POSTER_URL}${path}`;
  };

  const backdropSrc = resolveBackdropSrc();
  const posterSrc = resolvePosterSrc();

  const logoPath = tmdbMovie?.images?.logos
    ? selectBestLogo(tmdbMovie.images.logos, movie.original_language)
    : null;

  const ratings = extractMDBListRatings(mdblist);
  const tmdbRating =
    typeof tmdbMovie?.vote_average === "number" && tmdbMovie.vote_average > 0
      ? tmdbMovie.vote_average
      : ratings.tmdb
      ? ratings.tmdb.value / 10
      : null;

  const imdbId =
    tmdbMovie?.external_ids?.imdb_id ||
    tmdbMovie?.imdb_id ||
    mdblist?.ids?.imdb ||
    null;

  const cast = tmdbMovie?.credits?.cast ?? [];
  const crewGroups = groupCrewByRole(tmdbMovie?.credits?.crew ?? []);
  const indiaProviders = tmdbMovie?.["watch/providers"]?.results?.IN ?? null;
  const similarMovies = tmdbMovie?.similar?.results ?? [];

  const mdblistTrailerKey = extractYouTubeKey(mdblist?.trailer);
  const videos =
    tmdbMovie?.videos?.results && tmdbMovie.videos.results.length > 0
      ? tmdbMovie.videos.results
      : mdblistTrailerKey
      ? [
          {
            id: "mdblist-trailer",
            key: mdblistTrailerKey,
            name: `${movie.title} — Trailer`,
            site: "YouTube",
            type: "Trailer",
            official: true,
          },
        ]
      : [];

  const hasIndiaProviders = Boolean(
    indiaProviders &&
      ((indiaProviders.flatrate?.length ?? 0) > 0 ||
        (indiaProviders.free?.length ?? 0) > 0 ||
        (indiaProviders.ads?.length ?? 0) > 0 ||
        (indiaProviders.rent?.length ?? 0) > 0 ||
        (indiaProviders.buy?.length ?? 0) > 0)
  );

  const mdblistStreams = mdblist?.streams ?? [];
  const mdblistProviders = mdblist?.watch_providers ?? [];

  const countries =
    tmdbMovie?.production_countries && tmdbMovie.production_countries.length > 0
      ? tmdbMovie.production_countries.map((c) => c.name).join(", ")
      : mdblist?.country || null;

  const companies =
    tmdbMovie?.production_companies && tmdbMovie.production_companies.length > 0
      ? tmdbMovie.production_companies.map((c) => c.name)
      : mdblist?.production_companies?.map((c) => c.name) ?? [];

  const budgetFormatted = formatCurrency(
    tmdbMovie?.budget || mdblist?.budget
  );
  const revenueFormatted = formatCurrency(
    tmdbMovie?.revenue || mdblist?.revenue
  );
  const runtimeMinutes = tmdbMovie?.runtime || mdblist?.runtime;
  const releaseDate = tmdbMovie?.release_date || mdblist?.released;
  const tagline = tmdbMovie?.tagline || mdblist?.tagline;

  const ratingCards = [
    tmdbRating !== null
      ? {
          label: "TMDB",
          score: `${tmdbRating.toFixed(1)} / 10`,
          sub: formatVotes(
            tmdbMovie?.vote_count ?? ratings.tmdb?.votes ?? null
          ),
          accent: "text-sky-400 border-sky-500/30 bg-sky-500/10",
        }
      : null,
    ratings.imdb
      ? {
          label: "IMDb",
          score: `${ratings.imdb.value.toFixed(1)} / 10`,
          sub: formatVotes(ratings.imdb.votes),
          accent: "text-amber-400 border-amber-500/30 bg-amber-500/10",
        }
      : null,
    ratings.rottenTomatoesCritic
      ? {
          label: "Rotten Tomatoes",
          score: `${ratings.rottenTomatoesCritic.value}%`,
          sub: "Critics",
          accent: "text-red-400 border-red-500/30 bg-red-500/10",
        }
      : null,
    ratings.rottenTomatoesAudience
      ? {
          label: "RT Audience",
          score: `${ratings.rottenTomatoesAudience.value}%`,
          sub: "Audience",
          accent: "text-orange-400 border-orange-500/30 bg-orange-500/10",
        }
      : null,
    ratings.metacritic
      ? {
          label: "Metacritic",
          score: `${ratings.metacritic.value} / 100`,
          sub: formatVotes(ratings.metacritic.votes),
          accent: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
        }
      : null,
    ratings.letterboxd
      ? {
          label: "Letterboxd",
          score: `${ratings.letterboxd.value.toFixed(1)} / 5`,
          sub: formatVotes(ratings.letterboxd.votes),
          accent: "text-lime-400 border-lime-500/30 bg-lime-500/10",
        }
      : null,
    ratings.trakt
      ? {
          label: "Trakt",
          score: `${ratings.trakt.value}%`,
          sub: formatVotes(ratings.trakt.votes),
          accent: "text-rose-400 border-rose-500/30 bg-rose-500/10",
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <NavBar />

      <main className="flex-1 pt-16">
        {/* HERO SECTION */}
        <section className="relative min-h-[70vh] w-full overflow-hidden">
          {backdropSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={backdropSrc}
              alt={movie.title}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
            />
          )}
          <div className="absolute inset-0 bg-linear-to-r from-neutral-950 via-neutral-950/85 to-neutral-950/40" />
          <div className="absolute inset-0 bg-linear-to-t from-surface via-surface/30 to-black/50" />

          <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-2 rounded-full bg-zinc-900/80 px-4 py-2 text-xs font-medium text-zinc-200 ring-1 ring-zinc-700 transition hover:bg-zinc-800 hover:text-white sm:mb-8"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>

            <div className="grid items-end gap-6 md:grid-cols-[220px_1fr] md:gap-8 lg:grid-cols-[270px_1fr]">
              {posterSrc && (
                <div className="mx-auto w-44 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl md:mx-0 md:w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterSrc}
                    alt={movie.title}
                    className="aspect-3/5 h-auto w-full object-cover"
                  />
                </div>
              )}

              <div className="min-w-0 space-y-4 sm:space-y-5">
                {logoPath ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getTmdbLogoUrl(logoPath)}
                    alt={movie.title}
                    className="max-h-20 w-auto max-w-[min(85vw,320px)] object-contain 
                    object-left drop-shadow-2xl sm:max-h-20 sm:max-w-sm"
                  />
                ) : (
                  <MovieTitleLogo
                    movieId={movie.id}
                    title={movie.title}
                    language={movie.original_language}
                    size="hero"
                  />
                )}

                {tagline && (
                  <p className="text-sm italic text-zinc-400 sm:text-base">
                    “{tagline}”
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-300 sm:gap-4 sm:text-sm">
                  {tmdbRating !== null && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2.5 py-1 text-amber-300 ring-1 ring-amber-500/30">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {tmdbRating.toFixed(1)}
                    </span>
                  )}

                  {releaseDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-zinc-400" />
                      {releaseDate}
                    </span>
                  )}

                  {runtimeMinutes ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-zinc-400" />
                      {runtimeMinutes} min
                    </span>
                  ) : null}

                  <span className="inline-flex items-center gap-1.5 uppercase">
                    <Globe className="h-4 w-4 text-zinc-400" />
                    {movie.original_language === "ml"
                      ? "Malayalam"
                      : movie.original_language}
                  </span>

                  {mdblist?.certification && (
                    <span className="rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-300">
                      {mdblist.certification}
                    </span>
                  )}
                </div>

                {movie.genres && movie.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {movie.genres.map((g) => (
                      <span
                        key={g.id}
                        className="rounded-full border border-zinc-700/80 bg-zinc-900/70 px-3 py-1 text-xs text-zinc-300"
                      >
                        {g.name}
                      </span>
                    ))}
                  </div>
                )}

                <p className="max-w-2xl text-sm leading-relaxed text-zinc-200 sm:text-base">
                  {movie.overview || "No overview available."}
                </p>

                <MovieDetailActions movie={movie} />
              </div>
            </div>
          </div>
        </section>

        {/* BODY SECTIONS */}
        <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
          {/* RATINGS (TMDB + MDBList) */}
          {ratingCards.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Ratings &amp; Reviews
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
                {ratingCards.map((card) => (
                  <div
                    key={card.label}
                    className={`rounded-xl border p-3.5 ${card.accent}`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                      {card.label}
                    </p>
                    <p className="mt-1 text-lg font-black text-white sm:text-xl">
                      {card.score}
                    </p>
                    {card.sub && (
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {card.sub}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* STREAMING PROVIDERS (INDIA DEFAULT) */}
          <section className="space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Tv className="h-5 w-5 text-brand" />
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Where to Watch (India)
                </h2>
              </div>

              {indiaProviders?.link && (
                <a
                  href={indiaProviders.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
                >
                  JustWatch / TMDB
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {hasIndiaProviders ? (
              <div className="space-y-5">
                <ProviderGroup
                  label="Subscription Streaming"
                  providers={indiaProviders?.flatrate}
                />
                <ProviderGroup
                  label="Free / Ad-Supported"
                  providers={[
                    ...(indiaProviders?.free ?? []),
                    ...(indiaProviders?.ads ?? []),
                  ]}
                />
                <ProviderGroup
                  label="Rent"
                  providers={indiaProviders?.rent}
                />
                <ProviderGroup
                  label="Buy"
                  providers={indiaProviders?.buy}
                />
              </div>
            ) : (
              <p className="text-sm text-zinc-400">
                No India (IN) OTT streaming, rent, or purchase availability
                reported by TMDB for this title.
              </p>
            )}

            {(mdblistStreams.length > 0 || mdblistProviders.length > 0) && (
              <div className="border-t border-zinc-800/80 pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  MDBList Global Streaming &amp; Digital Catalog
                </p>
                <div className="flex flex-wrap gap-2">
                  {mdblistStreams.map((s) => (
                    <span
                      key={`stream-${s.id}`}
                      className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200"
                    >
                      Stream: {s.name}
                    </span>
                  ))}
                  {mdblistProviders.map((p) => (
                    <span
                      key={`prov-${p.id}`}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300"
                    >
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* TRAILERS & VIDEOS */}
          <MovieTrailersSection videos={videos} movieTitle={movie.title} />

          {/* CAST */}
          {cast.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-brand" />
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Top Cast
                </h2>
              </div>

              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 sm:gap-4">
                {cast.slice(0, 24).map((person) => (
                  <div
                    key={`${person.id}-${person.character ?? ""}`}
                    className="w-28 shrink-0 overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950 sm:w-36"
                  >
                    <div className="aspect-2/3 w-full bg-zinc-900">
                      {person.profile_path ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`${TMDB_PROFILE_URL}${person.profile_path}`}
                          alt={person.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-zinc-900 text-lg font-bold text-zinc-500">
                          {person.name
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="line-clamp-1 text-xs font-bold text-white sm:text-sm">
                        {person.name}
                      </p>
                      {person.character && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-400">
                          {person.character}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* CREW & PRODUCTION DETAILS */}
          {(crewGroups.length > 0 ||
            countries ||
            companies.length > 0 ||
            budgetFormatted ||
            revenueFormatted ||
            mdblist?.awards) && (
            <section className="grid gap-6 lg:grid-cols-2">
              {crewGroups.length > 0 && (
                <div className="space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-white sm:text-xl">
                    Key Crew
                  </h2>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    {crewGroups.map((group) => (
                      <div key={group.label}>
                        <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                          {group.label}
                        </dt>
                        <dd className="mt-1 text-sm text-zinc-100">
                          {group.names.join(", ")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              <div className="space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-brand" />
                  <h2 className="text-lg font-bold text-white sm:text-xl">
                    Production &amp; Box Office
                  </h2>
                </div>

                <dl className="grid gap-4 sm:grid-cols-2">
                  {countries && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Country
                      </dt>
                      <dd className="mt-1 text-sm text-zinc-100">
                        {countries}
                      </dd>
                    </div>
                  )}

                  {budgetFormatted && (
                    <div>
                      <dt className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        <DollarSign className="h-3.5 w-3.5" />
                        Budget
                      </dt>
                      <dd className="mt-1 text-sm text-zinc-100">
                        {budgetFormatted}
                      </dd>
                    </div>
                  )}

                  {revenueFormatted && (
                    <div>
                      <dt className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        <DollarSign className="h-3.5 w-3.5" />
                        Revenue
                      </dt>
                      <dd className="mt-1 text-sm text-zinc-100">
                        {revenueFormatted}
                      </dd>
                    </div>
                  )}

                  {imdbId && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        External Links
                      </dt>
                      <dd className="mt-1">
                        <a
                          href={`https://www.imdb.com/title/${imdbId}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-amber-400 hover:underline"
                        >
                          IMDb ({imdbId})
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                {companies.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Production Companies
                    </p>
                    <p className="mt-1 text-sm text-zinc-200">
                      {companies.join(" • ")}
                    </p>
                  </div>
                )}

                {mdblist?.awards && (
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                      <Award className="h-4 w-4" />
                      Awards &amp; Recognition
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                      {mdblist.awards}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* SIMILAR MOVIES */}
        {similarMovies.length > 0 && (
          <div className="pb-12">
            <RowCards title="Similar Movies" movies={similarMovies} />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
