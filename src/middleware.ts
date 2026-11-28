import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/Watchlist") {
    const url = req.nextUrl.clone();
    url.pathname = "/watchlist";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/Watchlist"],
};
