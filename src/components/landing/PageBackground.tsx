"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Set before the page paints: every time the home page opens, the background plays alone and sharp first. */
export const INTRO_SCRIPT = `(function(){try{var d=document.documentElement;if(location.hash||matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.classList.add("lp-intro");setTimeout(function(){d.classList.remove("lp-intro")},13000)}catch(e){}})()`;

/** The page starts fading in at 7 seconds and is fully in by 9. */
const INTRO_MS = 7000;

/**
 * The home page's background: a faint, soft radar texture (pale blue, or deep navy in dark mode) that covers the
 * whole page, stays put while it scrolls and moves at half speed. The still frame shows first and stays for
 * reduced motion. Each time the page opens the sharp radar plays alone, full screen and at full speed, for
 * seven seconds; then the page fades in slowly over the soft one, fully in by nine. Any click, key or scroll
 * starts that sooner.
 */
export function PageBackground() {
  const ref = useRef<HTMLVideoElement>(null);
  const clearRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [intro, setIntro] = useState(false);
  // Opening the page from another one inside the site doesn't run the script above: start the opening here.
  useLayoutEffect(() => {
    if (!location.hash && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("lp-intro");
    return () => document.documentElement.classList.remove("lp-intro");
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const mode = dark ? "dark" : "light";
    v.src = `/home/soft-${mode}.mp4`;
    v.playbackRate = 0.5;
    v.play().then(() => (v.playbackRate = 0.5)).catch(() => {});

    const root = document.documentElement;
    const c = clearRef.current;
    if (!c || !root.classList.contains("lp-intro")) return;
    setIntro(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = () => {
      clearTimeout(timer);
      for (const e of ["pointerdown", "keydown", "wheel", "touchstart"]) window.removeEventListener(e, end);
    };
    const end = () => {
      off();
      if (c.currentTime) v.currentTime = c.currentTime;
      root.classList.remove("lp-intro");
      setIntro(false);
    };
    for (const e of ["pointerdown", "keydown", "wheel", "touchstart"]) window.addEventListener(e, end, { passive: true });
    c.src = `/home/clear-${mode}.mp4`;
    c.onplaying = () => {
      clearTimeout(timer);
      timer = setTimeout(end, INTRO_MS);
    };
    let gone = false;
    c.play().catch(() => gone || end());
    timer = setTimeout(end, INTRO_MS + 2000);
    return () => {
      gone = true;
      off();
    };
  }, []);
  return (
    <div className={`lp-bg${playing ? " lp-bg-playing" : ""}`} aria-hidden>
      <video ref={ref} muted loop playsInline preload="none" onPlaying={() => setPlaying(true)} />
      <video ref={clearRef} className={`lp-bg-clear${intro ? " lp-bg-on" : ""}`} muted loop playsInline preload="none" />
    </div>
  );
}
