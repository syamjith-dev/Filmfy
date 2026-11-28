import { NextRequest, NextResponse } from "next/server";
import { discoverMovies, getPopularMovies } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const type = searchParams.get("type");
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

    const results =
      type === "popular"
        ? await getPopularMovies(page)
        : await discoverMovies({
            language: searchParams.get("language") ?? "ml",
            genre: searchParams.get("genre") ?? undefined,
            sortBy: searchParams.get("sortBy") ?? "popularity.desc",
            page,
          });

    return NextResponse.json(
      { results },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "TMDB error";
    return NextResponse.json({ message, results: [] }, { status: 502 });
  }
}
