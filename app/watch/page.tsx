import VideoStudio from "@/components/VideoStudio";

export default function WatchPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="font-mono text-[11px] uppercase tracking-widest text-marker">Watch</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold uppercase text-paper md:text-5xl">
        Upload a video.
      </h1>
      <p className="mt-4 max-w-2xl text-dim">
        Audio is extracted right in your browser, transcribed with real
        timestamps, and grouped into chapters — each one checked against what
        was actually said.
      </p>
      <div className="mt-10">
        <VideoStudio />
      </div>
    </main>
  );
}
