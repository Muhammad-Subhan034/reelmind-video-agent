import { NextResponse } from "next/server";
import { listVideoRuns } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const runs = await listVideoRuns();
  return NextResponse.json({ runs });
}
