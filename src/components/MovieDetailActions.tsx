"use client";

import React, { useState } from "react";
import { Check, Play, Plus } from "lucide-react";
import { Movie } from "@/types/movie";
import { usePlayer } from "@/context/PlayerContext";
import { useAuth } from "@/context/AuthContext";

export default function MovieDetailActions({ movie }: { movie: Movie }) {
  const { playTrailer, showToast } = usePlayer();
  const { watchlistIds, addToWatchlist } = useAuth();
  const [adding, setAdding] = useState(false);

  const isAdded = watchlistIds.includes(movie.id);

  const handleAdd = async () => {
    if (adding) return;
    setAdding(true);
    const res = await addToWatchlist(movie);
    setAdding(false);
    showToast(res.message, res.ok ? "success" : "error");
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      <button
        onClick={() => playTrailer(movie.id, movie.title)}
        className="inline-flex items-center gap-2 rounded-md bg-brand px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-brand-hover"
      >
        <Play className="h-4 w-4 fill-white" />
        Watch Trailer
      </button>

      <button
        onClick={handleAdd}
        disabled={isAdded || adding}
        className={`inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition ${
          isAdded
            ? "bg-emerald-600/30 text-emerald-200 ring-1 ring-emerald-500/50"
            : "bg-zinc-800 text-white ring-1 ring-zinc-700 hover:bg-zinc-700"
        }`}
      >
        {isAdded ? (
          <>
            <Check className="h-4 w-4" />
            In My List
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" />
            Add to My List
          </>
        )}
      </button>
    </div>
  );
}
