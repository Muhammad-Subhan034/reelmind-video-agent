"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";

/** Shared 3D tilt-on-hover for cards — pointer position maps to a gentle
 *  rotateX/rotateY, eased back to flat on leave. Skipped on coarse (touch)
 *  pointers and under reduced motion, where the .card-glow CSS class alone
 *  carries the hover feedback. */
export default function TiltCard({
  children,
  className,
  as: Tag = "div",
  strength = 6,
}: {
  children: ReactNode;
  className?: string;
  as?: React.ElementType;
  strength?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);

  function onMouseMove(e: React.MouseEvent) {
    const el = ref.current;
    if (!el) return;
    if (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, {
      rotateX: py * -strength,
      rotateY: px * strength,
      duration: 0.4,
      ease: "power2.out",
      transformPerspective: 900,
    });
  }

  function onMouseLeave() {
    const el = ref.current;
    if (!el) return;
    gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.6, ease: "power3.out" });
  }

  return (
    <Tag
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className={`[transform-style:preserve-3d] ${className ?? ""}`}
    >
      {children}
    </Tag>
  );
}
