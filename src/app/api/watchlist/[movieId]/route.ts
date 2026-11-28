import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Watchlist from "@/models/Watchlist";
import { verifyAuthHeader } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ movieId: string }> }
) {
  const user = verifyAuthHeader(req);
  if (!user) {
    return NextResponse.json({ message: "Access denied" }, { status: 401 });
  }

  try {
    await connectDB();
    const { movieId } = await context.params;

    const movie = await Watchlist.findOneAndDelete({
      userId: user.id,
      movieId: Number(movieId),
    });

    if (!movie) {
      return NextResponse.json({ message: "Movie not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Movie removed successfully",
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Server Error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
