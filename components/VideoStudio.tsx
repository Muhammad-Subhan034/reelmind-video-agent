"use client";

import { useRef, useState } from "react";
import { extractAudioFromVideo } from "@/lib/extract-audio";

type Chapter = { time: number; label: string; summary: string; entailmentScore: number | null };
type Run = { title: string; chapters: Chapter[]; faithfulnessScore: number };

function fmtTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function scoreTone(score: number | null) {
  if (score === null) return "text-dim";
  if (score >= 0.7) return "text-verified";
  if (score >= 0.4) return "text-marker";
  return "text-flagged";
}

export default function VideoStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "extracting" | "transcribing" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFile(f: File) {
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
    setRun(null);
    setError(null);
    setStage("idle");
  }

  async function process() {
    if (!file || !videoRef.current) return;
    setError(null);
    setRun(null);
    setStage("extracting");
    setProgress(0);

    try {
      const audioBlob = await extractAudioFromVideo(videoRef.current, setProgress);
      setStage("transcribing");

      const form = new FormData();
      form.append("audio", audioBlob, "audio.webm");
      form.append("title", file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/summarize", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Processing failed");
      setRun(data.run);
      setStage("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStage("idle");
    }
  }

  function seekTo(time: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      videoRef.current.volume = 1;
      videoRef.current.play();
    }
  }

  return (
    <div>
      <div className="rounded-sm border border-paper/12 bg-reel-raised p-6">
        {!videoUrl ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-sm border-2 border-dashed border-paper/25 px-6 py-16 text-center hover:border-marker"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <p className="font-medium text-paper">Drop a video here, or click to browse</p>
            <p className="mt-1 text-xs text-dim">
              MP4 or WebM with an audio track — keep it under ~2 minutes for a snappy demo
            </p>
          </div>
        ) : (
          <>
            <video ref={videoRef} src={videoUrl} controls className="w-full rounded-sm bg-black" />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={process}
                disabled={stage === "extracting" || stage === "transcribing"}
                className="rounded-sm bg-marker px-5 py-2.5 font-mono text-[13px] uppercase tracking-wide text-reel disabled:opacity-50"
              >
                {stage === "extracting"
                  ? `Extracting audio… ${Math.round(progress * 100)}%`
                  : stage === "transcribing"
                    ? "Transcribing & drafting chapters…"
                    : "Process video"}
              </button>
              <button
                onClick={() => {
                  setVideoUrl(null);
                  setFile(null);
                  setRun(null);
                }}
                className="rounded-sm border border-paper/20 px-4 py-2 font-mono text-[12px] uppercase tracking-wide text-paper"
              >
                Choose another
              </button>
            </div>
            {stage === "extracting" && (
              <div className="mt-3 h-1.5 rounded-full bg-paper/10">
                <div
                  className="h-1.5 rounded-full bg-marker transition-[width]"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            )}
          </>
        )}
        {error && <p className="mt-3 text-sm text-flagged">{error}</p>}
      </div>

      {run && (
        <div className="mt-8 space-y-6">
          <div className="rounded-sm border border-paper/12 bg-reel-raised p-6">
            <p className="font-mono text-[11px] uppercase tracking-wide text-dim">
              Overall faithfulness
            </p>
            <p className={`mt-2 font-display text-4xl font-extrabold ${scoreTone(run.faithfulnessScore)}`}>
              {Math.round(run.faithfulnessScore * 100)}%
            </p>
          </div>

          <div className="rounded-sm border border-paper/12 bg-reel-raised p-6">
            <h2 className="font-display text-xl font-bold text-paper">Chapters</h2>
            <div className="mt-4 space-y-3">
              {run.chapters.map((ch, i) => (
                <button
                  key={i}
                  onClick={() => seekTo(ch.time)}
                  className="flex w-full items-start gap-4 rounded-sm border border-paper/10 p-3 text-left hover:border-marker/50"
                >
                  <span className="font-mono text-sm text-marker">{fmtTime(ch.time)}</span>
                  <span className="flex-1">
                    <span className="block font-medium text-paper">{ch.label}</span>
                    <span className="block text-sm text-dim">{ch.summary}</span>
                  </span>
                  <span className={`shrink-0 font-mono text-xs ${scoreTone(ch.entailmentScore)}`}>
                    {ch.entailmentScore === null ? "—" : `${Math.round(ch.entailmentScore * 100)}%`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
