import { listVideoRuns, usingLiveDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function scoreTone(score: number) {
  if (score >= 0.7) return "text-verified";
  if (score >= 0.4) return "text-marker";
  return "text-flagged";
}

export default async function HistoryPage() {
  const runs = await listVideoRuns();

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <p className="font-mono text-[11px] uppercase tracking-widest text-marker">History</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold uppercase text-paper md:text-5xl">
        Every video, kept.
      </h1>
      <p className="mt-4 max-w-2xl text-dim">
        {usingLiveDb
          ? "Reading from the live Postgres run log."
          : "No DATABASE_URL configured — reading from this server's in-memory log, which resets on redeploy."}
      </p>

      <div className="mt-10 space-y-4">
        {runs.length === 0 && (
          <p className="rounded-sm border border-paper/12 bg-reel-raised p-6 text-center text-sm text-dim">
            No videos processed yet — try /watch.
          </p>
        )}
        {runs.map((r) => (
          <div key={r.id} className="rounded-sm border border-paper/12 bg-reel-raised p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg font-bold text-paper">{r.title}</p>
              <span className={`font-mono text-sm ${scoreTone(r.faithfulnessScore)}`}>
                {Math.round(r.faithfulnessScore * 100)}% faithful
              </span>
            </div>
            <p className="mt-1 text-xs text-dim">
              {r.chapters.length} chapters · {r.chunkCount} transcript segments ·{" "}
              {new Date(r.createdAt).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}
