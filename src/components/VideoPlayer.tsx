"use client";

import React, { useEffect } from "react";
import YouTube from "react-youtube";
import { X } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";

export default function VideoPlayer() {
  const { urlId, videoTitle, setUrlId } = usePlayer();

  useEffect(() => {
    if (!urlId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUrlId("");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [urlId, setUrlId]);

  if (!urlId) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm sm:p-8"
      onClick={() => setUrlId("")}
      role="dialog"
      aria-modal="true"
      aria-label={videoTitle || "Trailer Player"}
    >
      <div
        className="relative w-full max-w-5xl overflow-hidden rounded-xl border border-zinc-800 bg-black shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3">
          <h3 className="truncate text-sm font-semibold text-zinc-100 sm:text-base">
            {videoTitle || "Official Trailer"}
          </h3>
          <button
            onClick={() => setUrlId("")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800/80 text-zinc-300 transition hover:bg-red-600 hover:text-white"
            aria-label="Close trailer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          <YouTube
            videoId={urlId}
            className="h-full w-full"
            iframeClassName="h-full w-full"
            opts={{
              width: "100%",
              height: "100%",
              playerVars: {
                autoplay: 1,
                mute: 0,
                controls: 1,
                rel: 0,
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}
