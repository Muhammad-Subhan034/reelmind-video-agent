import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { transcribeWithTimestamps, hfChat, nliEntailment } from "@/lib/hf";
import { insertVideoRun, type Chapter } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 90;

function fmtTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("audio") as File | null;
  const title = (form.get("title") as string) || "Untitled video";
  if (!file) return NextResponse.json({ error: "No audio provided" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");

  const chunks = await transcribeWithTimestamps(base64);
  if (!chunks || chunks.length === 0) {
    return NextResponse.json(
      { error: "Transcription failed or the audio had no detectable speech." },
      { status: 422 }
    );
  }

  // Numbered lines rather than raw timestamps in the prompt: asking an 8B model
  // to precisely reproduce a decimal number like "16.06" in its JSON output is
  // unreliable in practice (it defaulted every chapter to 0 in testing) — asking
  // it to pick a line INDEX it only needs to copy a small integer, then we look
  // up the real timestamp for that line ourselves, deterministically.
  const transcriptText = chunks.map((c, i) => `[${i}] (${fmtTime(c.start)}) ${c.text}`).join("\n");

  const raw = await hfChat(
    [
      {
        role: "system",
        content:
          'Given a numbered, timestamped transcript, group it into 3-5 logical chapters. Each chapter\'s "startLine" must be the integer index of the transcript line where that chapter begins — copy the number in brackets exactly, do not invent one. Respond as JSON: {"chapters": [{"startLine": number, "label": string, "summary": string}]}. The label is a short title (3-6 words); the summary is one sentence, grounded only in what the transcript actually says. No markdown, no commentary.',
      },
      { role: "user", content: transcriptText },
    ],
    { maxTokens: 500 }
  );

  if (!raw) {
    return NextResponse.json({ error: "The chapter-drafting model call failed — try again." }, { status: 502 });
  }

  let draftChapters: { startLine: number; label: string; summary: string }[] = [];
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    draftChapters = JSON.parse(cleaned).chapters ?? [];
  } catch {
    return NextResponse.json({ error: "Could not parse the drafted chapters — try again." }, { status: 502 });
  }
  draftChapters = draftChapters
    .filter((ch) => Number.isInteger(ch.startLine) && ch.startLine >= 0 && ch.startLine < chunks.length)
    .sort((a, b) => a.startLine - b.startLine);

  if (draftChapters.length === 0) {
    return NextResponse.json(
      { error: "The model didn't return any valid chapter markers — try again." },
      { status: 502 }
    );
  }

  const chapters: Chapter[] = await Promise.all(
    draftChapters.map(async (ch, i): Promise<Chapter> => {
      const nextLine = draftChapters[i + 1]?.startLine ?? chunks.length;
      const segment = chunks
        .slice(ch.startLine, nextLine)
        .map((c) => c.text)
        .join(" ")
        .trim();
      const premise = segment || chunks.map((c) => c.text).join(" ");
      const score = await nliEntailment(premise, ch.summary);
      return { time: chunks[ch.startLine].start, label: ch.label, summary: ch.summary, entailmentScore: score };
    })
  );

  const scored = chapters.filter((c) => c.entailmentScore !== null);
  const faithfulnessScore = scored.length
    ? scored.reduce((sum, c) => sum + (c.entailmentScore ?? 0), 0) / scored.length
    : 0;

  const now = new Date().toISOString();
  const run = {
    id: randomUUID(),
    title,
    chunkCount: chunks.length,
    chapters,
    faithfulnessScore,
    createdAt: now,
  };
  await insertVideoRun(run);

  return NextResponse.json({ run, transcriptChunks: chunks });
}
