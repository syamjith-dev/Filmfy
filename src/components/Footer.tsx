import React from "react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-neutral-950 px-4 py-12 text-zinc-400 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 sm:grid-cols-3">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">
              <span className="text-brand">F</span>ilmFy
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Movies • Trailers • Endless Entertainment
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <h4 className="mb-1 font-semibold text-zinc-200">Explore</h4>
            <Link href="/" className="transition hover:text-white">
              Home
            </Link>
            <Link href="/#browse" className="transition hover:text-white">
              Movies
            </Link>
            <Link href="/search" className="transition hover:text-white">
              Search
            </Link>
            <Link href="/watchlist" className="transition hover:text-white">
              My List
            </Link>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <h4 className="mb-1 font-semibold text-zinc-200">Account</h4>
            <Link href="/login" className="transition hover:text-white">
              Sign In
            </Link>
            <Link href="/sign-up" className="transition hover:text-white">
              Create Account
            </Link>
            <Link
              href="/forgot-password"
              className="transition hover:text-white"
            >
              Reset Password
            </Link>
          </div>
        </div>

        <div className="mt-10 border-t border-zinc-800/70 pt-6 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} Filmfy. All Rights Reserved.
        </div>
      </div>
    </footer>
  );
}
