import { neon } from "@neondatabase/serverless";

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

let schemaReady: Promise<void> | null = null;

function ensureSchema(): Promise<void> {
  if (!sql) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS video_runs (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          chunk_count INTEGER NOT NULL,
          chapters JSONB NOT NULL,
          faithfulness_score NUMERIC NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
    })();
  }
  return schemaReady;
}

export type Chapter = {
  time: number;
  label: string;
  summary: string;
  entailmentScore: number | null;
};

export type VideoRun = {
  id: string;
  title: string;
  chunkCount: number;
  chapters: Chapter[];
  faithfulnessScore: number;
  createdAt: string;
};

const memRuns: VideoRun[] = [];

export async function insertVideoRun(r: VideoRun): Promise<void> {
  await ensureSchema();
  if (!sql) return void memRuns.unshift(r);
  await sql`
    INSERT INTO video_runs (id, title, chunk_count, chapters, faithfulness_score, created_at)
    VALUES (${r.id}, ${r.title}, ${r.chunkCount}, ${JSON.stringify(r.chapters)}, ${r.faithfulnessScore}, ${r.createdAt})
  `;
}

export async function listVideoRuns(): Promise<VideoRun[]> {
  await ensureSchema();
  if (!sql) return memRuns;
  const rows = await sql`SELECT * FROM video_runs ORDER BY created_at DESC LIMIT 100`;
  return rows.map((r) => ({
    id: r.id as string,
    title: r.title as string,
    chunkCount: r.chunk_count as number,
    chapters: r.chapters as Chapter[],
    faithfulnessScore: Number(r.faithfulness_score),
    createdAt: new Date(r.created_at as string).toISOString(),
  }));
}

export const usingLiveDb = Boolean(sql);
