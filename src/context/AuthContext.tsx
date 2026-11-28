"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AuthUser, Movie, WatchlistItem } from "@/types/movie";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  watchlistIds: number[];
  isReady: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  refreshWatchlist: () => Promise<void>;
  addToWatchlist: (movie: Movie) => Promise<{ ok: boolean; message: string }>;
  removeFromWatchlist: (
    movieId: number
  ) => Promise<{ ok: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [watchlistIds, setWatchlistIds] = useState<number[]>([]);
  const [isReady, setIsReady] = useState(false);

  const fetchWatchlistIds = useCallback(async (authToken: string) => {
    try {
      const res = await fetch("/api/watchlist", {
        headers: { Authorization: authToken },
      });
      if (!res.ok) return;
      const items: WatchlistItem[] = await res.json();
      setWatchlistIds(items.map((item) => item.movieId));
    } catch {
      // Ignore silent background fetch errors
    }
  }, []);

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser) as AuthUser);
        fetchWatchlistIds(storedToken);
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setIsReady(true);
    }
  }, [fetchWatchlistIds]);

  const login = useCallback(
    (newToken: string, newUser: AuthUser) => {
      localStorage.setItem("token", newToken);
      localStorage.setItem("user", JSON.stringify(newUser));
      setToken(newToken);
      setUser(newUser);
      fetchWatchlistIds(newToken);
    },
    [fetchWatchlistIds]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
    setWatchlistIds([]);
  }, []);

  const refreshWatchlist = useCallback(async () => {
    if (!token) return;
    await fetchWatchlistIds(token);
  }, [token, fetchWatchlistIds]);

  const addToWatchlist = useCallback(
    async (movie: Movie): Promise<{ ok: boolean; message: string }> => {
      if (!token) {
        return { ok: false, message: "Please login first!" };
      }
      try {
        const res = await fetch("/api/watchlist/add", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: token,
          },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            poster: movie.poster_path,
            backdrop: movie.backdrop_path,
            vote_average: movie.vote_average,
            original_language: movie.original_language,
            overview: movie.overview,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            message: data.message || "Failed to add movie",
          };
        }
        setWatchlistIds((prev) =>
          prev.includes(movie.id) ? prev : [...prev, movie.id]
        );
        return {
          ok: true,
          message: data.message || "Added to My List!",
        };
      } catch {
        return { ok: false, message: "Network error adding movie" };
      }
    },
    [token]
  );

  const removeFromWatchlist = useCallback(
    async (movieId: number): Promise<{ ok: boolean; message: string }> => {
      if (!token) {
        return { ok: false, message: "Please login first!" };
      }
      try {
        const res = await fetch(`/api/watchlist/${movieId}`, {
          method: "DELETE",
          headers: { Authorization: token },
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            message: data.message || "Failed to remove movie",
          };
        }
        setWatchlistIds((prev) => prev.filter((id) => id !== movieId));
        return {
          ok: true,
          message: data.message || "Removed from My List",
        };
      } catch {
        return { ok: false, message: "Network error removing movie" };
      }
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        watchlistIds,
        isReady,
        login,
        logout,
        refreshWatchlist,
        addToWatchlist,
        removeFromWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
