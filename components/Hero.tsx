"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import Link from "next/link";
import TimelineReveal from "./TimelineReveal";
import WaveformField from "./WaveformField";

export default function Hero() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const masks = rootRef.current?.querySelectorAll<HTMLElement>(".mask i") ?? [];
    const rest = rootRef.current?.querySelectorAll<HTMLElement>("[data-hero-fade]") ?? [];

    if (reduceMotion) return;

    gsap.set(masks, { yPercent: 110 });
    gsap.set(rest, { opacity: 0, y: 16 });

    document.documentElement.style.overflow = "hidden";
    const release = () => {
      document.documentElement.style.overflow = "";
    };

    const tl = gsap.timeline({ delay: 0.15, onComplete: release });
    tl.to(masks, { yPercent: 0, duration: 1.1, ease: "power4.out", stagger: 0.045 });
    tl.fromTo(
      rest,
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.08 },
      "-=0.6"
    );

    const failsafe = window.setTimeout(() => {
      if (tl.progress() < 1) tl.progress(1);
      release();
    }, 2500);

    return () => {
      window.clearTimeout(failsafe);
      tl.kill();
      release();
    };
  }, []);

  return (
    <section ref={rootRef} className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
      <WaveformField />
      <div className="grid items-center gap-16 md:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p
            data-hero-fade
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-paper/15 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-dim"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-marker" />
            Every chapter checked against the transcript
          </p>
          <h1 className="font-display text-5xl font-extrabold uppercase leading-[1.02] tracking-tight text-paper sm:text-6xl md:text-7xl">
            <span className="mask">
              <i>Skip the</i>
            </span>
            <br />
            <span className="mask">
              <i className="text-marker">scrubbing.</i>
            </span>
          </h1>
          <p data-hero-fade className="mt-7 max-w-md text-lg leading-relaxed text-dim">
            Reelmind transcribes a real video, drafts timestamped chapters,
            and checks every chapter summary against what was actually said —
            the same faithfulness technique as our research agent, reused
            because it works.
          </p>
          <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/watch"
              data-cursor-hover
              className="sheen rounded-sm bg-marker px-6 py-3 font-mono text-[13px] uppercase tracking-wide text-reel transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-10px_var(--marker)]"
            >
              Upload a video →
            </Link>
            <Link
              href="/methodology"
              data-cursor-hover
              className="rounded-sm border border-paper/20 px-6 py-3 font-mono text-[13px] uppercase tracking-wide text-paper transition-colors hover:border-marker/50 hover:bg-reel-raised"
            >
              How it processes
            </Link>
          </div>
        </div>
        <div className="flex justify-center md:justify-end">
          <TimelineReveal />
        </div>
      </div>
    </section>
  );
}
