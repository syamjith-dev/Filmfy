"use client";

import React from "react";
import { Film, Play } from "lucide-react";
import { MovieVideo } from "@/types/movie";
import { usePlayer } from "@/context/PlayerContext";

interface MovieTrailersSectionProps {
  videos: MovieVideo[];
  movieTitle: string;
}

export default function MovieTrailersSection({
  videos,
  movieTitle,
}: MovieTrailersSectionProps) {
  const { setUrlId } = usePlayer();

  const youtubeVideos = videos
    .filter((v) => v.site === "YouTube" && Boolean(v.key))
    .sort((a, b) => {
      const rank = (v: MovieVideo) => {
        if (v.type === "Trailer" && v.official) return 0;
        if (v.type === "Trailer") return 1;
        if (v.type === "Teaser") return 2;
        return 3;
      };
      return rank(a) - rank(b);
    })
    .slice(0, 8);

  if (youtubeVideos.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Film className="h-5 w-5 text-brand" />
        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Trailers &amp; Videos
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {youtubeVideos.map((video) => (
          <button
            key={video.id}
            onClick={() => setUrlId(video.key)}
            className="group overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950 text-left transition hover:border-zinc-600"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://i.ytimg.com/vi/${video.key}/hqdefault.jpg`}
                alt={`${movieTitle} - ${video.name}`}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/35 transition group-hover:bg-black/20">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/95 text-white shadow-lg transition group-hover:scale-110">
                  <Play className="h-5 w-5 fill-white pl-0.5" />
                </span>
              </div>
              <span className="absolute left-2.5 top-2.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 backdrop-blur">
                {video.official ? `Official ${video.type}` : video.type}
              </span>
            </div>

            <div className="p-3">
              <p className="line-clamp-2 text-xs font-semibold text-zinc-100 group-hover:text-white sm:text-sm">
                {video.name}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
