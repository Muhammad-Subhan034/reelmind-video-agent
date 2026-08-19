const HF_ROUTER_URL = "https://router.huggingface.co/v1/chat/completions";
const WHISPER_URL = "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3";
const DEFAULT_MODEL = process.env.HF_CHAT_MODEL || "meta-llama/Llama-3.1-8B-Instruct:novita";
const NLI_MODEL = process.env.HF_NLI_MODEL || "facebook/bart-large-mnli";

export type TranscriptChunk = { text: string; start: number; end: number | null };

export async function transcribeWithTimestamps(base64Audio: string): Promise<TranscriptChunk[] | null> {
  const token = process.env.HUGGINGFACE_API_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(WHISPER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ inputs: base64Audio, parameters: { return_timestamps: true } }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) {
      console.error("Whisper error", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    const chunks = data?.chunks;
    if (!Array.isArray(chunks)) return null;
    return chunks.map((c: { text: string; timestamp: [number, number | null] }) => ({
      text: c.text.trim(),
      start: c.timestamp?.[0] ?? 0,
      end: c.timestamp?.[1] ?? null,
    }));
  } catch (err) {
    console.error("Whisper call failed", err);
    return null;
  }
}

export async function hfChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: { maxTokens?: number; temperature?: number } = {}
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
      console.error("HF router error", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() ?? null;
  } catch (err) {
    console.error("HF router call failed", err);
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
