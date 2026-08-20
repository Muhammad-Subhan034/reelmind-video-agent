import VideoStudio from "@/components/VideoStudio";
import Reveal from "@/components/Reveal";

export default function WatchPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Reveal as="p" className="font-mono text-[11px] uppercase tracking-widest text-marker">
        Watch
      </Reveal>
      <Reveal as="h1" className="mt-3 font-display text-4xl font-extrabold uppercase text-paper md:text-5xl">
        Upload a video.
      </Reveal>
      <Reveal as="p" delay={0.05} className="mt-4 max-w-2xl text-dim">
        Audio is extracted right in your browser, transcribed with real
        timestamps, and grouped into chapters — each one checked against what
        was actually said.
      </Reveal>
      <div className="mt-10">
        <VideoStudio />
      </div>
    </main>
  );
}
