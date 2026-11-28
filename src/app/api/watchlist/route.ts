import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Watchlist from "@/models/Watchlist";
import { verifyAuthHeader } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = verifyAuthHeader(req);
  if (!user) {
    return NextResponse.json({ message: "Access denied" }, { status: 401 });
  }

  try {
    await connectDB();
    const movies = await Watchlist.find({ userId: user.id }).sort({
      createdAt: -1,
    });
    return NextResponse.json(movies, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, message: "Server Error" },
      { status: 500 }
    );
  }
}
