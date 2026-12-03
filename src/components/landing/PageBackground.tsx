"use client";

import { useEffect, useRef } from "react";

/**
 * The home page's background: a very light (or, in dark mode, very dark) moving radar that covers the whole
 * page and stays put while it scrolls. The still frame shows first and stays for reduced motion.
 */
export function PageBackground() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    v.src = `/home/bg-${dark ? "dark" : "light"}.mp4`;
    v.play().catch(() => {});
  }, []);
  return (
    <div className="lp-bg" aria-hidden>
      <video ref={ref} muted loop playsInline preload="none" />
    </div>
  );
}
