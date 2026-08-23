/**
 * Hugging Face's per-account shared inference credit is small enough that
 * this whole portfolio's testing traffic exhausts it repeatedly (see
 * /methodology and the project memory). Rather than one token, this reads a
 * POOL of tokens from separate HF accounts and rotates across them: a call
 * that hits 402 (credits exhausted) or 429 (rate limited) on one token is
 * retried on the next token in the pool before giving up. `HUGGINGFACE_API_TOKEN`
 * and any `HUGGINGFACE_API_TOKEN_<n>` env vars are all pooled together.
 */
function collectTokens(): string[] {
  const seen = new Set<string>();
  const primary = process.env.HUGGINGFACE_API_TOKEN;
  if (primary) seen.add(primary);
  for (let i = 1; i <= 12; i++) {
    const v = process.env[`HUGGINGFACE_API_TOKEN_${i}`];
    if (v) seen.add(v);
  }
  return [...seen];
}

let tokens: string[] | null = null;
function getTokens(): string[] {
  if (!tokens) tokens = collectTokens();
  return tokens;
}

// Sticky cursor: once a token is found to work, later calls within this warm
// serverless instance start there instead of re-trying already-exhausted
// tokens from index 0 every time.
let cursor = 0;

export function poolSize(): number {
  return getTokens().length;
}

/** Same signature as fetch(), but the Authorization header is set internally
 *  per attempt and rotated across the token pool on 402/429. Returns the
 *  final Response either way (success, or the last exhausted attempt's
 *  response if every token in the pool is out of quota). */
export async function hfFetch(url: string, init: Omit<RequestInit, "headers"> & { headers?: Record<string, string> } = {}): Promise<Response> {
  const pool = getTokens();
  if (pool.length === 0) {
    throw new Error("No HUGGINGFACE_API_TOKEN configured");
  }

  let lastRes: Response | null = null;
  for (let attempt = 0; attempt < pool.length; attempt++) {
    const idx = (cursor + attempt) % pool.length;
    const token = pool[idx];
    const res = await fetch(url, {
      ...init,
      headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` },
    });

    // 402 = this account's credit is exhausted, 429 = rate-limited, 401/403 =
    // token invalid/revoked/insufficient-permission — none of these are the
    // request's fault, so try the next account in the pool rather than
    // failing outright.
    const rotatable = res.status === 402 || res.status === 429 || res.status === 401 || res.status === 403;
    if (!rotatable) {
      cursor = idx;
      return res;
    }

    // Drain the body so the connection can be reused, then fall through to
    // the next token in the pool.
    await res.text().catch(() => {});
    lastRes = res;
    if (pool.length > 1) {
      console.error(`HF token[${idx}] returned ${res.status} — rotating to next token in pool`);
    }
  }

  // Every token in the pool is exhausted/rate-limited.
  return lastRes!;
}
