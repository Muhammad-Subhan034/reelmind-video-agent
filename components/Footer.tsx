export default function Footer() {
  return (
    <footer className="mt-auto border-t border-paper/10 bg-[#0d0a08] text-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <p className="font-display text-lg font-extrabold uppercase">Reelmind</p>
        <p className="max-w-md text-sm text-dim">
          A demo-grade video understanding agent built to show the real
          pattern: real transcription, real timestamps, and every summary
          checked against the source before it ships.
        </p>
        <a
          href="https://github.com/Muhammad-Subhan034/reelmind-video-agent"
          className="font-mono text-[12px] uppercase tracking-wide text-dim underline decoration-dim/40 underline-offset-4 hover:text-paper"
        >
          Source on GitHub
        </a>
      </div>
    </footer>
  );
}
