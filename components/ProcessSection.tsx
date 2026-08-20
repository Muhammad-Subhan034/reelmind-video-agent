import Reveal from "./Reveal";
import ProcessTimeline from "./ProcessTimeline";

const STEPS = [
  {
    n: "01",
    title: "Extract audio",
    body: "Your video's audio track is pulled out right in the browser — the file never needs a server-side ffmpeg step.",
  },
  {
    n: "02",
    title: "Transcribe",
    body: "Whisper transcribes it with real sentence-level timestamps, not just a flat wall of text.",
  },
  {
    n: "03",
    title: "Draft chapters",
    body: "An LLM groups the transcript into a handful of logical chapters, each with a timestamp and a short summary.",
  },
  {
    n: "04",
    title: "Verify each one",
    body: "Every chapter summary is checked against its actual transcript segment by an independent NLI model before you see it.",
  },
];

export default function ProcessSection() {
  return (
    <section className="border-t border-paper/10 bg-reel-raised/40">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <Reveal as="p" className="font-mono text-[11px] uppercase tracking-widest text-marker">
          How it processes
        </Reveal>
        <div className="mt-10">
          <ProcessTimeline />
          <div className="grid gap-px overflow-hidden rounded-sm border border-paper/10 bg-paper/10 md:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 0.06} variant={i % 2 === 0 ? "fade-up" : "scale-in"}>
                <div className="card-glow h-full border border-transparent bg-reel p-6">
                  <span className="font-display text-3xl font-extrabold text-paper/20">{step.n}</span>
                  <h3 className="mt-4 font-display text-xl font-bold text-paper">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-dim">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
