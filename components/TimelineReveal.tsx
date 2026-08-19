"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

const CHAPTERS = [
  { time: "0:00", label: "Intro", pos: 6 },
  { time: "1:24", label: "The problem", pos: 32 },
  { time: "3:10", label: "Live demo", pos: 61 },
  { time: "5:47", label: "Wrap-up", pos: 88 },
];

export default function TimelineReveal() {
  const playheadRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const chapterListRef = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      gsap.set(playheadRef.current, { left: "88%" });
      gsap.set(markerRefs.current, { scale: 1, opacity: 1 });
      gsap.set(chapterListRef.current, { opacity: 1, x: 0 });
      return;
    }

    gsap.set(markerRefs.current, { scale: 0, opacity: 0 });
    gsap.set(chapterListRef.current, { opacity: 0, x: -8 });
    gsap.set(playheadRef.current, { left: "0%" });

    const tl = gsap.timeline({ delay: 0.5 });
    CHAPTERS.forEach((ch, i) => {
      tl.to(playheadRef.current, { left: `${ch.pos}%`, duration: 0.5, ease: "power2.inOut" }, i === 0 ? undefined : "+=0.05");
      tl.to(markerRefs.current[i], { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(3)" }, "-=0.1");
      tl.to(chapterListRef.current[i], { opacity: 1, x: 0, duration: 0.35, ease: "power2.out" }, "-=0.2");
    });

    const failsafe = window.setTimeout(() => {
      if (tl.progress() < 1) tl.progress(1);
    }, 5000);

    return () => {
      window.clearTimeout(failsafe);
      tl.kill();
    };
  }, []);

  return (
    <div className="w-full max-w-sm rounded-sm border border-paper/12 bg-reel-raised p-6">
      <p className="font-mono text-[11px] uppercase tracking-widest text-dim">
        Chapters — detected live
      </p>

      <div className="relative mt-6 h-1.5 rounded-full bg-paper/10">
        <div ref={playheadRef} className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-marker shadow-[0_0_0_4px_var(--marker-soft)]" />
        {CHAPTERS.map((ch, i) => (
          <div
            key={ch.time}
            ref={(el) => {
              markerRefs.current[i] = el;
            }}
            className="absolute top-1/2 h-2.5 w-1 -translate-y-1/2 rounded-full bg-paper/50"
            style={{ left: `${ch.pos}%` }}
          />
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {CHAPTERS.map((ch, i) => (
          <div
            key={ch.time}
            ref={(el) => {
              chapterListRef.current[i] = el;
            }}
            className="flex items-center gap-3"
          >
            <span className="font-mono text-xs text-marker">{ch.time}</span>
            <span className="text-sm text-paper">{ch.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
