import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { transcribeWithTimestamps, getLastHfFailureReason } from "@/lib/hf";
import { draftChapters } from "@/lib/chapters";
import { insertVideoRun } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 90;

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("audio") as File | null;
  const title = (form.get("title") as string) || "Untitled video";
  if (!file) return NextResponse.json({ error: "No audio provided" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");

  const chunks = await transcribeWithTimestamps(base64);
  if (!chunks || chunks.length === 0) {
    const reason = getLastHfFailureReason();
    const error =
      reason === "credits"
        ? "The transcription model is temporarily unavailable — Hugging Face's shared inference credit for this account is exhausted. This isn't about your video; it needs the account owner to add credit or wait for the next reset."
        : "Transcription failed or the audio had no detectable speech.";
    return NextResponse.json({ error, reason: reason ?? "empty" }, { status: 422 });
  }

  // Chapter drafting depends on a separate, occasionally flaky paid LLM
  // provider — a real transcript that took a while to produce is too
  // valuable to throw away just because that last step hiccupped. Return
  // the transcript either way; the client offers a "Draft chapters" retry
  // that reuses it without re-transcribing.
  const draft = await draftChapters(chunks);
  if (!draft.ok) {
    return NextResponse.json({
      run: null,
      transcriptChunks: chunks,
      title,
      chaptersError: draft.error,
    });
  }

  const now = new Date().toISOString();
  const run = {
    id: randomUUID(),
    title,
    chunkCount: chunks.length,
    chapters: draft.chapters,
    faithfulnessScore: draft.faithfulnessScore,
    createdAt: now,
  };
  await insertVideoRun(run);

  return NextResponse.json({ run, transcriptChunks: chunks });
}
