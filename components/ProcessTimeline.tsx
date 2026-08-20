"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const STEP_COUNT = 4;

/** The connective tissue between the four processing steps — a literal
 *  scrub line that fills in as you scroll past this section, with a tick
 *  per step that lights up amber the moment its stage should read as
 *  "reached". Mirrors the hero's TimelineReveal at a smaller scale, reused
 *  because a pipeline of stages is the same shape as a video's chapters. */
export default function ProcessTimeline() {
  const rootRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const tickRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const root = rootRef.current;
    const fill = fillRef.current;
    if (!root || !fill) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      fill.style.width = "100%";
      tickRefs.current.forEach((t) => t?.classList.replace("bg-paper/25", "bg-marker"));
      return;
    }

    const st = ScrollTrigger.create({
      trigger: root,
      start: "top 80%",
      end: "+=350",
      scrub: 0.4,
      onUpdate: (self) => {
        fill.style.width = `${self.progress * 100}%`;
        tickRefs.current.forEach((tick, i) => {
          if (!tick) return;
          const lit = self.progress >= (i + 1) / STEP_COUNT - 0.02;
          tick.classList.toggle("bg-marker", lit);
          tick.classList.toggle("bg-paper/25", !lit);
        });
      },
    });

    return () => {
      st.kill();
    };
  }, []);

  return (
    <div ref={rootRef} className="relative mb-6 h-[3px] w-full rounded-full bg-paper/10" aria-hidden="true">
      <div ref={fillRef} className="h-full w-0 rounded-full bg-marker" />
      {Array.from({ length: STEP_COUNT }, (_, i) => (
        <div
          key={i}
          ref={(el) => {
            tickRefs.current[i] = el;
          }}
          className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper/25 transition-colors duration-300"
          style={{ left: `${((i + 0.5) / STEP_COUNT) * 100}%` }}
        />
      ))}
    </div>
  );
}
