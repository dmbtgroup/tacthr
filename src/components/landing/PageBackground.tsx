"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The home page's background: a faint, soft radar texture (pale blue, or deep navy in dark mode) that covers the
 * whole page, stays put while it scrolls and moves at half speed. The still frame shows first and stays for
 * reduced motion.
 */
export function PageBackground() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    v.src = `/home/soft-${dark ? "dark" : "light"}.mp4`;
    v.playbackRate = 0.5;
    v.play().then(() => (v.playbackRate = 0.5)).catch(() => {});
  }, []);
  return (
    <div className={`lp-bg${playing ? " lp-bg-playing" : ""}`} aria-hidden>
      <video ref={ref} muted loop playsInline preload="none" onPlaying={() => setPlaying(true)} />
    </div>
  );
}
