import React from "react";
import Link from "next/link";

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-black px-4 py-12">
      {/* Background image with dark cinematic overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40"
        style={{ backgroundImage: "url('/bg.webp')" }}
      />
      <div className="absolute inset-0 bg-linear-to-t from-black via-black/75 to-black/80" />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-8 shadow-2xl backdrop-blur-md">
        <div className="mb-6 text-center">
          <Link
            href="/"
            className="inline-block text-3xl font-black tracking-tight text-white"
          >
            <span className="text-brand">F</span>ilmfy
          </Link>
          <h1 className="mt-3 text-xl font-bold text-white">{title}</h1>
          {subtitle && (
            <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
          )}
        </div>

        {children}

        <p className="mt-8 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} Filmfy. All Rights Reserved.
        </p>
      </div>
    </div>
  );
}
