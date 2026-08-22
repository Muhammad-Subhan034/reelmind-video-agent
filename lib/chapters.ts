import { hfChat, nliEntailment, getLastHfFailureReason, type TranscriptChunk } from "@/lib/hf";
import type { Chapter } from "@/lib/db";

function fmtTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export type ChapterDraftResult =
  | { ok: true; chapters: Chapter[]; faithfulnessScore: number }
  | { ok: false; error: string };

/** Groups a transcript into verified chapters. Split out from the summarize
 *  route so a video that transcribed fine but hit a transient failure on
 *  this (LLM-dependent) step can retry just this part, without re-running
 *  the expensive extraction + transcription that already succeeded. */
export async function draftChapters(chunks: TranscriptChunk[]): Promise<ChapterDraftResult> {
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
    const reason = getLastHfFailureReason();
    const error =
      reason === "credits"
        ? "The chapter-drafting model is temporarily unavailable — Hugging Face's shared inference credit for this account is exhausted. Retry once the account owner adds credit or the next reset happens."
        : "The chapter-drafting model call failed — try again.";
    return { ok: false, error };
  }

  let draft: { startLine: number; label: string; summary: string }[] = [];
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    draft = JSON.parse(cleaned).chapters ?? [];
  } catch {
    return { ok: false, error: "Could not parse the drafted chapters — try again." };
  }
  draft = draft
    .filter((ch) => Number.isInteger(ch.startLine) && ch.startLine >= 0 && ch.startLine < chunks.length)
    .sort((a, b) => a.startLine - b.startLine);

  if (draft.length === 0) {
    return { ok: false, error: "The model didn't return any valid chapter markers — try again." };
  }

  const chapters: Chapter[] = await Promise.all(
    draft.map(async (ch, i): Promise<Chapter> => {
      const nextLine = draft[i + 1]?.startLine ?? chunks.length;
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

  return { ok: true, chapters, faithfulnessScore };
}
