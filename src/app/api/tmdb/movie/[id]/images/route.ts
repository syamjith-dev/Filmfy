
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TMDBLogo = {
  file_path: string;
  iso_639_1: string | null;
  vote_average: number;
  vote_count: number;
  width: number;
  height: number;
};

type TMDBImagesResponse = {
  id: number;
  logos?: TMDBLogo[];
};

function getTMDBHeaders(): HeadersInit {
  const accessToken =
    process.env.TMDB_ACCESS_TOKEN ||
    process.env.TMDB_READ_ACCESS_TOKEN;

  if (accessToken) {
    return {
      Authorization: `Bearer ${accessToken}`,
      accept: "application/json",
    };
  }

  return {
    accept: "application/json",
  };
}

function getTMDBUrl(movieId: string, language: string) {
  const url = new URL(
    `https://api.themoviedb.org/3/movie/${movieId}/images`
  );

  const accessToken =
    process.env.TMDB_ACCESS_TOKEN ||
    process.env.TMDB_READ_ACCESS_TOKEN;

  // Use the v3 API key if a Bearer token is not configured.
  if (!accessToken) {
    const apiKey = process.env.TMDB_API_KEY;

    if (!apiKey) {
      throw new Error(
        "TMDB credentials missing. Set TMDB_API_KEY or TMDB_ACCESS_TOKEN."
      );
    }

    url.searchParams.set("api_key", apiKey);
  }

  // Include the requested language, English and language-neutral logos.
  const languages = [
    language,
    "en",
    "null",
  ].filter((value, index, array) => array.indexOf(value) === index);

  url.searchParams.set(
    "include_image_language",
    languages.join(",")
  );

  return url.toString();
}

function selectBestLogo(
  logos: TMDBLogo[],
  language: string
): TMDBLogo | null {
  if (!logos.length) return null;

  const validLogos = logos.filter(
    (logo) =>
      typeof logo.file_path === "string" &&
      logo.file_path.startsWith("/")
  );

  if (!validLogos.length) return null;

  const languagePriority = [
    language,
    "en",
    null,
  ];

  for (const preferredLanguage of languagePriority) {
    const matches = validLogos.filter(
      (logo) => logo.iso_639_1 === preferredLanguage
    );

    if (matches.length) {
      return [...matches].sort((a, b) => {
        const scoreA =
          (a.vote_average || 0) * 2 +
          Math.log10((a.vote_count || 0) + 1);

        const scoreB =
          (b.vote_average || 0) * 2 +
          Math.log10((b.vote_count || 0) + 1);

        return scoreB - scoreA;
      })[0];
    }
  }

  // Last fallback: highest-rated available logo.
  return [...validLogos].sort(
    (a, b) =>
      (b.vote_average || 0) - (a.vote_average || 0)
  )[0];
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    // Validate the TMDB movie ID.
    if (!/^\d+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid movie ID" },
        { status: 400 }
      );
    }

    const requestedLanguage =
      request.nextUrl.searchParams.get("include_image_language") ||
      "en";

    // Accept only valid two-letter language codes.
    const language = /^[a-z]{2}$/i.test(requestedLanguage)
      ? requestedLanguage.toLowerCase()
      : "en";

    let tmdbUrl: string;

    try {
      tmdbUrl = getTMDBUrl(id, language);
    } catch (error) {
      console.error(
        "[TMDB Logo] Configuration error:",
        error instanceof Error ? error.message : error
      );

      return NextResponse.json(
        { error: "TMDB API credentials are not configured." },
        { status: 500 }
      );
    }

    const response = await fetch(tmdbUrl, {
      method: "GET",
      headers: getTMDBHeaders(),
      signal: AbortSignal.timeout(12000),
      next: {
        revalidate: 86400,
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();

      console.error("[TMDB Logo] Upstream request failed:", {
        movieId: id,
        status: response.status,
        response: errorBody.slice(0, 500),
      });

      return NextResponse.json(
        {
          error: "TMDB image request failed.",
          tmdbStatus: response.status,
        },
        {
          status:
            response.status === 404
              ? 404
              : response.status === 429
                ? 429
                : 502,
        }
      );
    }

    const data: TMDBImagesResponse = await response.json();

    const logos = Array.isArray(data.logos)
      ? data.logos
      : [];

    const selectedLogo = selectBestLogo(
      logos,
      language
    );

    return NextResponse.json(
      {
        movieId: Number(id),
        logoPath: selectedLogo?.file_path ?? null,
        logoUrl: selectedLogo
          ? `https://image.tmdb.org/t/p/original${selectedLogo.file_path}`
          : null,
        logoLanguage: selectedLogo?.iso_639_1 ?? null,
        totalLogos: logos.length,
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (error) {
    console.error("[TMDB Logo] Route error:", error);

    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError");

    return NextResponse.json(
      {
        error: isTimeout
          ? "TMDB request timed out."
          : "Unable to fetch movie logos.",
      },
      { status: isTimeout ? 504 : 500 }
    );
  }
}
