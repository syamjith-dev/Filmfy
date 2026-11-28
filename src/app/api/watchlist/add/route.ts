import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Watchlist from "@/models/Watchlist";
import { verifyAuthHeader } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = verifyAuthHeader(req);
  if (!user) {
    return NextResponse.json({ message: "Access denied" }, { status: 401 });
  }

  try {
    await connectDB();
    const {
      movieId,
      title,
      poster,
      backdrop,
      vote_average,
      original_language,
      overview,
    } = await req.json();

    const exists = await Watchlist.findOne({
      userId: user.id,
      movieId,
    });

    if (exists) {
      return NextResponse.json(
        { message: "Movie already added" },
        { status: 400 }
      );
    }

    const movie = new Watchlist({
      userId: user.id,
      movieId,
      title,
      poster,
      backdrop,
      vote_average,
      original_language,
      overview,
    });

    await movie.save();

    return NextResponse.json(
      {
        success: true,
        message: "Movie added successfully",
        movie,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Server Error" },
      { status: 500 }
    );
  }
}
