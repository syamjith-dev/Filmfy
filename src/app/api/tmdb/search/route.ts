import { NextRequest, NextResponse } from "next/server";
import { searchMovies } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (!q) {
      return NextResponse.json({ results: [] });
    }
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? "1") || 1);
    const results = await searchMovies(q, page);
    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "TMDB error";
    return NextResponse.json({ message, results: [] }, { status: 502 });
  }
}
