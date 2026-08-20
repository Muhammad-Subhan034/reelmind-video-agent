export default function StatTile({
  label,
  value,
  tone = "neutral",
  hint,
}: {
  label: string;
  value: string;
  tone?: "neutral" | "good" | "critical";
  hint?: string;
}) {
  const toneClass =
    tone === "good" ? "text-verified" : tone === "critical" ? "text-flagged" : "text-paper";

  return (
    <div className="card-glow h-full rounded-sm border border-paper/12 bg-reel-raised p-5">
      <p className="font-mono text-[11px] uppercase tracking-wide text-dim">{label}</p>
      <p className={`mt-2 font-body text-3xl font-semibold ${toneClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-dim">{hint}</p>}
    </div>
  );
}
