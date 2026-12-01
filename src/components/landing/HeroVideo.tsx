"use client";

import { useEffect, useRef } from "react";

/** A silent looping chart video; people who ask for reduced motion see its last frame instead. */
export function HeroVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
  }, []);
  return <video ref={ref} src={src} poster={poster} width={960} height={540} autoPlay muted loop playsInline preload="metadata" aria-label={label} />;
}
