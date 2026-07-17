import { NextResponse } from "next/server";
import { checkHealth, searchAndProfile } from "@/lib/supermemory";

export const dynamic = "force-dynamic";

/** POST — semantic recall + profile from Supermemory (required path) */
export async function POST(req: Request) {
  const health = await checkHealth();
  if (!health.ok) {
    return NextResponse.json(
      {
        error: health.error ?? "Supermemory unavailable",
        health,
        results: [],
        profile: { static: [], dynamic: [] },
      },
      { status: 503 }
    );
  }

  const body = await req.json();
  const query = String(body.query ?? "").trim();
  if (!query) {
    return NextResponse.json({
      results: [],
      profile: { static: [], dynamic: [] },
      source: "supermemory",
    });
  }

  try {
    const recall = await searchAndProfile(query, Number(body.limit) || 5);
    return NextResponse.json({
      results: recall.memories,
      profile: recall.profile,
      searchTimingMs: recall.searchTimingMs,
      source: "supermemory",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        error: msg,
        results: [],
        profile: { static: [], dynamic: [] },
        source: "supermemory",
      },
      { status: 502 }
    );
  }
}
