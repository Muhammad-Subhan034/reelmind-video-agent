import Reveal from "@/components/Reveal";

const STEPS = [
  {
    title: "1. Extract audio, client-side",
    body: "video.captureStream() taps the decoded audio track live while the clip plays (muted); MediaRecorder records just that track to a webm/opus blob. No server-side ffmpeg, no video file ever needs to leave the browser in full — only the extracted audio is uploaded.",
  },
  {
    title: "2. Transcribe with real timestamps",
    body: "Whisper (openai/whisper-large-v3) transcribes the audio with return_timestamps: true, giving sentence-level start/end times — the actual anchor points chapters get built from.",
  },
  {
    title: "3. Draft chapters",
    body: "An LLM groups the timestamped transcript into 3-5 chapters, each anchored to a real transcript timestamp — not an estimate — with a short label and one-sentence summary.",
  },
  {
    title: "4. Verify each chapter",
    body: "Every chapter summary is checked against its own transcript segment by facebook/bart-large-mnli — the same independent NLI-entailment technique used in Verascope, reused here because it's already proven to work.",
  },
];

export default function MethodologyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Reveal as="p" className="font-mono text-[11px] uppercase tracking-widest text-marker">
        Methodology
      </Reveal>
      <Reveal as="h1" className="mt-3 font-display text-4xl font-extrabold uppercase text-paper md:text-5xl">
        How it actually works.
      </Reveal>
      <Reveal as="p" delay={0.05} className="mt-4 max-w-2xl text-dim">
        Nothing about the extraction or the verification is a black box.
      </Reveal>

      <div className="mt-10 space-y-6">
        {STEPS.map((step, i) => (
          <Reveal key={step.title} delay={i * 0.05} variant="scrub-wipe">
            <div className="card-glow rounded-sm border border-paper/12 bg-reel-raised p-6">
              <h2 className="font-display text-xl font-bold text-paper">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-dim">{step.body}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal variant="scale-in">
        <div className="mt-6 card-glow rounded-sm border border-marker/25 bg-marker-soft/40 p-6">
          <h2 className="font-display text-xl font-bold text-paper">A real constraint, not hidden</h2>
          <p className="mt-2 text-sm leading-relaxed text-dim">
            captureStream() is a live tap — extracting audio takes as long as
            the video itself plays, not an instant upload. That&rsquo;s why
            longer clips take longer to process, shown honestly as a progress
            bar rather than a fake instant result.
          </p>
        </div>
      </Reveal>

      <Reveal variant="scale-in" delay={0.05}>
        <div className="mt-6 card-glow rounded-sm border border-paper/12 bg-reel-raised p-6">
          <h2 className="font-display text-xl font-bold text-paper">
            Transcription and chapter-drafting fail independently — on purpose
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-dim">
            Steps 2 and 3 above call two different models. Whisper (step 2)
            runs on Hugging Face&rsquo;s free-tier inference and has been
            reliable in testing, including on a real 4-minute video pushed
            through both the API directly and a full browser run. The chapter
            drafter (step 3) is a paid, routed model that has been observed to
            intermittently fail a single request and then succeed on the very
            next one — a transient provider hiccup, not a deterministic bug.
            Both calls now retry once automatically. If chapter drafting still
            fails, the app no longer throws the transcript away: you get the
            full timestamped transcript immediately, with a &ldquo;Draft
            chapters&rdquo; button that retries just that step — no
            re-uploading, no re-transcribing.
          </p>
        </div>
      </Reveal>
    </main>
  );
}
