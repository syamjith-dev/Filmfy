
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  LogOut,
  Search,
  User,
  X,
  Menu,
  Home,
  Compass,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePlayer } from "@/context/PlayerContext";

export default function NavBar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { showToast } = usePlayer();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Navbar scroll effect
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    onScroll();

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", onClickOutside);

    return () => {
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  // Close mobile menu on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleWatchlistClick = () => {
    setMobileMenuOpen(false);

    if (!user) {
      showToast("Please login first!", "info");
      router.push("/login");
    } else {
      router.push("/watchlist");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const q = searchQuery.trim();

    if (!q) return;

    router.push(`/search?q=${encodeURIComponent(q)}`);

    setSearchOpen(false);
    setMobileMenuOpen(false);
    setSearchQuery("");
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileMenuOpen(false);

    showToast("Logged out successfully", "info");
    router.push("/");
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-neutral-950/90 shadow-lg backdrop-blur-xl"
            : "bg-linear-to-b from-black/90 via-black/50 to-transparent"
        }`}
      >
        <nav
          className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-18 sm:px-6 lg:px-8"
          aria-label="Main navigation"
        >
          {/* Logo and Desktop Navigation */}
          <div className="flex min-w-0 items-center gap-6 lg:gap-10">
            <Link
              href="/"
              className="shrink-0 text-2xl font-black tracking-tight text-white transition hover:opacity-80 sm:text-3xl"
              aria-label="Filmfy Home"
            >
              <span className="text-brand">F</span>ilmfy
            </Link>

            <div className="hidden items-center gap-6 text-sm font-medium text-zinc-300 md:flex lg:gap-8">
              <Link
                href="/"
                className="transition hover:text-white"
              >
                Home
              </Link>

              <Link
                href="/#browse"
                className="transition hover:text-white"
              >
                Browse
              </Link>

              <button
                onClick={handleWatchlistClick}
                className="flex items-center gap-2 transition hover:text-white"
              >
                <Bookmark className="h-4 w-4 text-brand" />
                My List
              </button>
            </div>
          </div>

          {/* Right Side Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">

            {/* Search */}
            {searchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="absolute inset-x-3 top-18 z-50 flex items-center rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 shadow-xl sm:static sm:inset-auto sm:top-auto sm:w-auto sm:py-1.5"
              >
                <Search className="mr-2 h-4 w-4 shrink-0 text-zinc-400" />

                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search movies..."
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500 sm:w-36 sm:flex-none lg:w-48"
                />

                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                  }}
                  className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition hover:bg-zinc-800/80 hover:text-white"
                aria-label="Search movies"
              >
                <Search className="h-5 w-5" />
              </button>
            )}

            {/* Desktop User Actions */}
            {user ? (
              <div className="relative hidden sm:block" ref={dropdownRef}>
                <button
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                  className="flex items-center gap-2 rounded-full border border-zinc-700/80 bg-zinc-900/80 px-2.5 py-1.5 text-sm font-medium text-zinc-100 transition hover:border-zinc-500 sm:px-3"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>

                  <span className="hidden max-w-28 truncate md:inline">
                    {user.name}
                  </span>

                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 transition-transform ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-3 w-56 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/95 py-1 shadow-2xl backdrop-blur-xl">
                    <div className="border-b border-zinc-800 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-white">
                        {user.name}
                      </p>

                      <p className="mt-1 truncate text-xs text-zinc-400">
                        {user.email}
                      </p>
                    </div>

                    <Link
                      href="/watchlist"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                    >
                      <Bookmark className="h-4 w-4 text-brand" />
                      My List
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                    >
                      <LogOut className="h-4 w-4 text-brand" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
                >
                  Sign In
                </Link>

                <Link
                  href="/sign-up"
                  className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-brand-hover"
                >
                  Sign Up Free
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-200 transition hover:bg-zinc-800 md:hidden"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      {/* Mobile Navigation Drawer */}
      <div
        className={`fixed inset-x-0 top-16 z-40 border-b border-white/10 bg-neutral-950/98 shadow-2xl backdrop-blur-xl transition-all duration-300 sm:top-18 md:hidden ${
          mobileMenuOpen
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-3 opacity-0"
        }`}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="max-h-[calc(100dvh-64px)] overflow-y-auto px-5 pb-6 pt-4 sm:max-h-[calc(100dvh-72px)]">

          {/* Mobile Navigation Links */}
          <div className="space-y-1">
            <Link
              href="/"
              onClick={closeMobileMenu}
              tabIndex={mobileMenuOpen ? 0 : -1}
              className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
            >
              <Home className="h-5 w-5 text-brand" />
              Home
            </Link>

            <Link
              href="/#browse"
              onClick={closeMobileMenu}
              tabIndex={mobileMenuOpen ? 0 : -1}
              className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
            >
              <Compass className="h-5 w-5 text-brand" />
              Browse Movies
            </Link>

            <button
              onClick={handleWatchlistClick}
              tabIndex={mobileMenuOpen ? 0 : -1}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
            >
              <Bookmark className="h-5 w-5 text-brand" />
              My List
            </button>
          </div>

          <div className="my-4 border-t border-zinc-800" />

          {/* Mobile Account Section */}
          {user ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    {user.email}
                  </p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                tabIndex={mobileMenuOpen ? 0 : -1}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
              >
                <LogOut className="h-5 w-5 text-brand" />
                Logout
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/login"
                onClick={closeMobileMenu}
                tabIndex={mobileMenuOpen ? 0 : -1}
                className="flex items-center justify-center rounded-xl border border-zinc-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                Sign In
              </Link>

              <Link
                href="/sign-up"
                onClick={closeMobileMenu}
                tabIndex={mobileMenuOpen ? 0 : -1}
                className="flex items-center justify-center rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover"
              >
                Sign Up Free
              </Link>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-zinc-600">
            Discover your next favourite movie with Filmfy.
          </p>
        </div>
      </div>
    </>
  );
}
