"use client";

import { useEffect, useRef } from "react";

const TICKS = 4;

/** A site-wide scroll indicator styled as a video scrubber rather than a
 *  generic loading bar — a track, a lit fill, chapter-style tick marks, and
 *  a playhead dot riding the leading edge. Scrolling the page reads as
 *  scrubbing through it. Directly follows scroll position (no independent
 *  animation), so it stays meaningful under reduced motion without needing
 *  to be gated. */
export default function ScrubProgress() {
  const fillRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const tickRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    let raf = 0;

    function update() {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;

      if (fillRef.current) fillRef.current.style.width = `${pct * 100}%`;
      if (headRef.current) headRef.current.style.left = `${pct * 100}%`;

      tickRefs.current.forEach((tick, i) => {
        if (!tick) return;
        const at = (i + 1) / (TICKS + 1);
        tick.style.opacity = pct >= at ? "1" : "0.35";
      });
    }

    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[70] h-[3px]">
      <div className="relative h-full w-full bg-paper/10">
        <div
          ref={fillRef}
          className="h-full w-0 bg-marker transition-[width] duration-100 ease-out"
        />
        {Array.from({ length: TICKS }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              tickRefs.current[i] = el;
            }}
            className="absolute top-0 h-full w-px bg-reel/70 opacity-35 transition-opacity duration-300"
            style={{ left: `${((i + 1) / (TICKS + 1)) * 100}%` }}
          />
        ))}
        <div
          ref={headRef}
          className="absolute top-1/2 left-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-marker shadow-[0_0_8px_1px_var(--marker)] transition-[left] duration-100 ease-out"
        />
      </div>
    </div>
  );
}
