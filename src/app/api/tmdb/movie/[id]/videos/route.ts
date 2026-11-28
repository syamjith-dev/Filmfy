import { NextRequest, NextResponse } from "next/server";
import { getMovieVideos } from "@/lib/tmdb";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!/^\d+$/.test(id)) {
      return NextResponse.json(
        { message: "Invalid movie ID", results: [] },
        { status: 400 }
      );
    }
    const results = await getMovieVideos(id);
    return NextResponse.json(
      { results },
      {
        headers: {
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "TMDB error";
    return NextResponse.json({ message, results: [] }, { status: 502 });
  }
}
