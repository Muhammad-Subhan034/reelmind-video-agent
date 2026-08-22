const HF_ROUTER_URL = "https://router.huggingface.co/v1/chat/completions";
const WHISPER_URL = "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3";
const DEFAULT_MODEL = process.env.HF_CHAT_MODEL || "meta-llama/Llama-3.1-8B-Instruct:novita";
const NLI_MODEL = process.env.HF_NLI_MODEL || "facebook/bart-large-mnli";

export type TranscriptChunk = { text: string; start: number; end: number | null };

/** Set whenever an HF call fails, so the API route can tell "the provider's
 *  shared credit pool is empty" (billing, needs the account owner) apart
 *  from "the model genuinely returned nothing" (an actual audio/content
 *  problem) instead of blaming the user's input for an outage. Read
 *  immediately after the call that might have set it — good enough for a
 *  demo-grade app's request volume, not meant to survive real concurrency. */
export type HfFailureReason = "credits" | "error" | null;
let lastFailureReason: HfFailureReason = null;
export function getLastHfFailureReason(): HfFailureReason {
  return lastFailureReason;
}

/** This account's HF Inference Providers calls (the `hfChat` novita route,
 *  and TTS in the sibling Zaban project) have been observed to intermittently
 *  502/402 for a single request and then succeed on the very next one — a
 *  transient provider hiccup, not a deterministic failure. One retry with a
 *  short backoff turns that from a hard user-facing failure into an invisible
 *  blip, confirmed by direct testing against the live provider. */
async function withRetry<T>(fn: () => Promise<T | null>, attempts = 2): Promise<T | null> {
  let last: T | null = null;
  for (let i = 0; i < attempts; i++) {
    last = await fn();
    if (last !== null) return last;
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, 1200));
  }
  return last;
}

export async function transcribeWithTimestamps(base64Audio: string): Promise<TranscriptChunk[] | null> {
  return withRetry(() => transcribeOnce(base64Audio));
}

async function transcribeOnce(base64Audio: string): Promise<TranscriptChunk[] | null> {
  const token = process.env.HUGGINGFACE_API_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(WHISPER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ inputs: base64Audio, parameters: { return_timestamps: true } }),
      signal: AbortSignal.timeout(75_000),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("Whisper error", res.status, body);
      lastFailureReason = res.status === 402 ? "credits" : "error";
      return null;
    }
    const data = await res.json();
    const chunks = data?.chunks;
    if (!Array.isArray(chunks)) return null;
    lastFailureReason = null;
    return chunks.map((c: { text: string; timestamp: [number, number | null] }) => ({
      text: c.text.trim(),
      start: c.timestamp?.[0] ?? 0,
      end: c.timestamp?.[1] ?? null,
    }));
  } catch (err) {
    console.error("Whisper call failed", err);
    lastFailureReason = "error";
    return null;
  }
}

export async function hfChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: { maxTokens?: number; temperature?: number } = {}
): Promise<string | null> {
  return withRetry(() => hfChatOnce(messages, opts));
}

async function hfChatOnce(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: { maxTokens?: number; temperature?: number }
): Promise<string | null> {
  const token = process.env.HUGGINGFACE_API_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(HF_ROUTER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages,
        max_tokens: opts.maxTokens ?? 500,
        temperature: opts.temperature ?? 0.3,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("HF router error", res.status, body);
      lastFailureReason = res.status === 402 ? "credits" : "error";
      return null;
    }
    const data = await res.json();
    lastFailureReason = null;
    return data?.choices?.[0]?.message?.content?.trim() ?? null;
  } catch (err) {
    console.error("HF router call failed", err);
    lastFailureReason = "error";
    return null;
  }
}

/** Same verified NLI-entailment technique as Verascope (see that project's
 *  /methodology) — an independent model checks whether the source text
 *  actually supports the generated claim, reused here for chapter summaries
 *  against their transcript segment. */
export async function nliEntailment(premise: string, hypothesis: string): Promise<number | null> {
  const token = process.env.HUGGINGFACE_API_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://router.huggingface.co/hf-inference/models/${NLI_MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        inputs: premise,
        parameters: { candidate_labels: [hypothesis], multi_label: true, hypothesis_template: "{}" },
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) {
      console.error("NLI call error", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data?.[0]?.score ?? null;
  } catch (err) {
    console.error("NLI call failed", err);
    return null;
  }
}
