import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { draftChapters } from "@/lib/chapters";
import { insertVideoRun } from "@/lib/db";
import type { TranscriptChunk } from "@/lib/hf";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Re-drafts chapters from an already-transcribed run without re-extracting
 *  or re-transcribing the video — used to retry just the LLM step when it
 *  failed the first time (see /api/summarize). */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const chunks = body?.chunks as TranscriptChunk[] | undefined;
  const title = (body?.title as string) || "Untitled video";
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return NextResponse.json({ error: "chunks is required" }, { status: 400 });
  }

  const draft = await draftChapters(chunks);
  if (!draft.ok) {
    return NextResponse.json({ error: draft.error }, { status: 502 });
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

  return NextResponse.json({ run });
}
