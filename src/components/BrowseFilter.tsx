"use client";

import React, { useState } from "react";
import { Movie } from "@/types/movie";
import RowCards from "@/components/RowCards";

interface CategoryRow {
  id: string;
  title: string;
  movies: Movie[];
}

export default function BrowseFilter({ rows }: { rows: CategoryRow[] }) {
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const nonEmptyRows = rows.filter((row) => row.movies.length > 0);
  const visibleRows =
    activeCategory === "all"
      ? nonEmptyRows
      : nonEmptyRows.filter((row) => row.id === activeCategory);

  if (nonEmptyRows.length === 0) {
    return null;
  }

  return (
    <div id="browse" className="py-4 sm:py-6">
      <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 pb-3 sm:flex-wrap sm:overflow-visible sm:px-6 lg:px-8">
        <button
          onClick={() => setActiveCategory("all")}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition sm:py-1.5 sm:text-sm ${
            activeCategory === "all"
              ? "bg-brand text-white shadow-md shadow-brand/20"
              : "bg-zinc-900/90 text-zinc-300 ring-1 ring-zinc-800 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          All Categories
        </button>
        {nonEmptyRows.map((row) => (
          <button
            key={row.id}
            onClick={() => setActiveCategory(row.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition sm:py-1.5 sm:text-sm ${
              activeCategory === row.id
                ? "bg-brand text-white shadow-md shadow-brand/20"
                : "bg-zinc-900/90 text-zinc-300 ring-1 ring-zinc-800 hover:bg-zinc-800 hover:text-white"
            }`}
          >
            {row.title}
          </button>
        ))}
      </div>

      <div className="space-y-2 pb-12">
        {visibleRows.map((row) => (
          <RowCards key={row.id} title={row.title} movies={row.movies} />
        ))}
      </div>
    </div>
  );
}
