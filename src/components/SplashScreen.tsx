"use client";

import React, { useEffect, useState } from "react";

export default function SplashScreen() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const shown = sessionStorage.getItem("filmfy_splash_shown");
    if (shown) return;

    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("filmfy_splash_shown", "1");
    }, 450);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-200 flex items-center justify-center bg-black/95 transition-opacity duration-300">
      <div className="flex flex-col items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.webp"
          alt="Filmfy Logo"
          className="h-20 w-auto object-contain sm:h-28"
        />
      </div>
    </div>
  );
}
