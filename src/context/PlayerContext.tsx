"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import { MovieVideo } from "@/types/movie";

interface ToastState {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

interface PlayerContextValue {
  urlId: string;
  videoTitle: string;
  setUrlId: (id: string) => void;
  playTrailer: (movieId: number, title?: string) => Promise<void>;
  toast: ToastState | null;
  showToast: (
    message: string,
    type?: "success" | "error" | "info"
  ) => void;
  clearToast: () => void;
}

export const PlayerContext = createContext<PlayerContextValue | undefined>(
  undefined
);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [urlId, setUrlId] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      const id = Date.now();
      setToast({ id, message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3500);
    },
    []
  );

  const clearToast = useCallback(() => setToast(null), []);

  const playTrailer = useCallback(
    async (movieId: number, title?: string) => {
      try {
        const res = await fetch(`/api/tmdb/movie/${movieId}/videos`);
        if (!res.ok) {
          throw new Error("Failed to fetch trailer");
        }
        const data: { results: MovieVideo[] } = await res.json();
        const videos = data.results ?? [];

        if (videos.length === 0) {
          showToast("Sorry, trailer is not available for this title.", "info");
          return;
        }

        const preferred =
          videos.find(
            (v) => v.site === "YouTube" && v.type === "Trailer"
          ) ??
          videos.find((v) => v.site === "YouTube") ??
          videos[0];

        setVideoTitle(title ?? "Official Trailer");
        setUrlId(preferred.key);
      } catch {
        showToast("Unable to load trailer right now.", "error");
      }
    },
    [showToast]
  );

  return (
    <PlayerContext.Provider
      value={{
        urlId,
        videoTitle,
        setUrlId,
        playTrailer,
        toast,
        showToast,
        clearToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div
            className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md ${
              toast.type === "error"
                ? "border-red-500/40 bg-red-950/90 text-red-100"
                : toast.type === "success"
                ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-100"
                : "border-zinc-700 bg-zinc-900/95 text-zinc-100"
            }`}
          >
            <span className="flex-1">{toast.message}</span>
            <button
              onClick={clearToast}
              className="text-zinc-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return ctx;
}
