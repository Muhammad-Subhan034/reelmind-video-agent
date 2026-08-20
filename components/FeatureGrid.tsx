import Link from "next/link";
import Reveal from "./Reveal";
import TiltCard from "./TiltCard";

const FEATURES = [
  {
    href: "/watch",
    title: "Upload & watch",
    body: "A real video player with clickable, timestamped chapters, plus the full searchable transcript underneath — click any line to jump straight there.",
  },
  {
    href: "/methodology",
    title: "How it processes",
    body: "The exact client-side extraction and server-side transcription pipeline — nothing hidden.",
  },
  {
    href: "/evals",
    title: "Faithfulness evals",
    body: "Live chapter-level entailment scores across every real video processed — not a one-time benchmark.",
  },
  {
    href: "/history",
    title: "History",
    body: "Every video processed, every chapter generated, every faithfulness score — kept.",
  },
];

export default function FeatureGrid() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <Reveal as="p" className="font-mono text-[11px] uppercase tracking-widest text-marker">
        What's actually running
      </Reveal>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {FEATURES.map((feature, i) => (
          <Reveal key={feature.href} delay={i * 0.05} variant={i % 2 === 0 ? "scale-in" : "scrub-wipe"}>
            <TiltCard className="card-glow h-full rounded-sm border border-paper/12 bg-reel-raised">
              <Link
                href={feature.href}
                data-cursor-hover
                className="sheen group block h-full rounded-sm p-7"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold text-paper">{feature.title}</h3>
                  <span className="font-mono text-marker transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-dim">{feature.body}</p>
              </Link>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
