import { listVideoRuns } from "@/lib/db";
import StatTile from "@/components/charts/StatTile";

export const dynamic = "force-dynamic";

export default async function EvalsPage() {
  const runs = await listVideoRuns();
  const allChapters = runs.flatMap((r) => r.chapters);
  const scored = allChapters.filter((c) => c.entailmentScore !== null);

  const avgFaithfulness = runs.length
    ? runs.reduce((s, r) => s + r.faithfulnessScore, 0) / runs.length
    : 0;

  const buckets = {
    verified: scored.filter((c) => (c.entailmentScore ?? 0) >= 0.7).length,
    uncertain: scored.filter((c) => (c.entailmentScore ?? 0) >= 0.4 && (c.entailmentScore ?? 0) < 0.7).length,
    flagged: scored.filter((c) => (c.entailmentScore ?? 0) < 0.4).length,
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <p className="font-mono text-[11px] uppercase tracking-widest text-marker">Evals</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold uppercase text-paper md:text-5xl">
        Live, not one-time.
      </h1>
      <p className="mt-4 max-w-2xl text-dim">
        Computed from every real video this agent has actually processed.
        Upload one on{" "}
        <a href="/watch" className="underline">
          /watch
        </a>{" "}
        and these numbers move.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <StatTile label="Videos processed" value={String(runs.length)} />
        <StatTile
          label="Avg. faithfulness"
          value={runs.length ? `${Math.round(avgFaithfulness * 100)}%` : "—"}
          tone={avgFaithfulness >= 0.7 ? "good" : avgFaithfulness > 0 ? "critical" : "neutral"}
        />
        <StatTile label="Chapters scored" value={String(scored.length)} />
      </div>

      <div className="mt-10 rounded-sm border border-paper/12 bg-reel-raised p-6">
        <h2 className="font-display text-xl font-bold text-paper">Chapter-level entailment</h2>
        <div className="mt-5 space-y-3">
          {(
            [
              ["Verified (≥70%)", buckets.verified, "bg-verified"],
              ["Uncertain (40-70%)", buckets.uncertain, "bg-marker"],
              ["Flagged (<40%)", buckets.flagged, "bg-flagged"],
            ] as const
          ).map(([label, count, color]) => {
            const pct = scored.length ? (count / scored.length) * 100 : 0;
            return (
              <div key={label} className="flex items-center gap-3">
                <span className="w-40 shrink-0 font-mono text-[11px] uppercase text-dim">{label}</span>
                <div className="h-3 flex-1 rounded-full bg-paper/10">
                  <div className={`h-3 rounded-full ${color}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="w-10 shrink-0 text-right font-mono text-[11px] text-dim">{count}</span>
              </div>
            );
          })}
        </div>
        {scored.length === 0 && (
          <p className="mt-4 text-sm text-dim">No chapters scored yet — process a video to populate this.</p>
        )}
      </div>
    </main>
  );
}
