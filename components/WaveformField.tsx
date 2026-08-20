"use client";

import { useEffect, useRef } from "react";

type Bar = { base: number; phase: number; speed: number; marker: boolean };

const BAR_COUNT = 56;
const BAR_GAP_RATIO = 0.35;

/** The hero's ambient backdrop — the literal shape of the audio track
 *  Reelmind pulls out of every upload, quietly breathing, with a playhead
 *  sweeping across it like a scrub already in progress. Purely decorative:
 *  no pointer interaction, sits behind the hero copy at low opacity. */
export default function WaveformField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let bars: Bar[] = [];

    function resize() {
      const parent = canvas!.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      bars = Array.from({ length: BAR_COUNT }, (_, i) => ({
        base: 0.15 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 0.8,
        marker: i % 8 === 3,
      }));
    }

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let start = performance.now();

    function frame(now: number) {
      const t = (now - start) / 1000;
      ctx!.clearRect(0, 0, width, height);
      if (!width || !height || bars.length === 0) {
        raf = requestAnimationFrame(frame);
        return;
      }

      const slot = width / bars.length;
      const barWidth = slot * (1 - BAR_GAP_RATIO);
      const midY = height / 2;

      // The current "scrub" position, looping every 7s.
      const playheadX = ((t / 7) % 1) * width;

      bars.forEach((bar, i) => {
        const wobble = Math.sin(t * bar.speed + bar.phase) * 0.5 + 0.5;
        const amp = (bar.base * 0.55 + wobble * bar.base * 0.45) * height * 0.42;
        const x = i * slot + (slot - barWidth) / 2;

        const distFromPlayhead = Math.abs(x + barWidth / 2 - playheadX);
        const lit = Math.max(0, 1 - distFromPlayhead / 140);

        const baseAlpha = bar.marker ? 0.26 : 0.13;
        const alpha = baseAlpha + lit * 0.5;
        ctx!.fillStyle =
          bar.marker || lit > 0.15
            ? `rgba(242, 118, 46, ${alpha})`
            : `rgba(243, 237, 228, ${alpha})`;

        ctx!.fillRect(x, midY - amp, barWidth, amp * 2);
      });

      const grad = ctx!.createLinearGradient(playheadX, 0, playheadX, height);
      grad.addColorStop(0, "rgba(242, 118, 46, 0)");
      grad.addColorStop(0.5, "rgba(242, 118, 46, 0.4)");
      grad.addColorStop(1, "rgba(242, 118, 46, 0)");
      ctx!.fillStyle = grad;
      ctx!.fillRect(playheadX - 0.75, 0, 1.5, height);

      raf = requestAnimationFrame(frame);
    }

    if (reduceMotion) {
      // One static frame, landed mid-sweep rather than frozen at t=0, then
      // stop for good — no looping animation, content stays fully visible.
      start = performance.now() - 3500;
      const still = performance.now();
      const t = (still - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      const slot = width / bars.length;
      const barWidth = slot * (1 - BAR_GAP_RATIO);
      const midY = height / 2;
      bars.forEach((bar, i) => {
        const wobble = Math.sin(t * bar.speed + bar.phase) * 0.5 + 0.5;
        const amp = (bar.base * 0.55 + wobble * bar.base * 0.45) * height * 0.42;
        const x = i * slot + (slot - barWidth) / 2;
        const alpha = bar.marker ? 0.26 : 0.13;
        ctx.fillStyle = bar.marker ? `rgba(242, 118, 46, ${alpha})` : `rgba(243, 237, 228, ${alpha})`;
        ctx.fillRect(x, midY - amp, barWidth, amp * 2);
      });
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
      style={{
        maskImage: "linear-gradient(to bottom, transparent, black 30%, black 75%, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent, black 30%, black 75%, transparent)",
      }}
    />
  );
}
