import { NextResponse } from "next/server";
import {
  listVault,
  persistGeneration,
  checkHealth,
} from "@/lib/supermemory";

export const dynamic = "force-dynamic";

/** GET — list Memory Vault crystals from Supermemory only */
export async function GET() {
  const health = await checkHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: health.error ?? "Supermemory unavailable", health, memories: [] },
      { status: 503 }
    );
  }

  try {
    const memories = await listVault();
    return NextResponse.json({ memories, source: "supermemory", health });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: msg, memories: [], source: "supermemory" },
      { status: 502 }
    );
  }
}

/** POST — persist a completed generation into Supermemory */
export async function POST(req: Request) {
  const health = await checkHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: health.error ?? "Supermemory unavailable", health },
      { status: 503 }
    );
  }

  const body = await req.json();
  const content = String(body.content ?? "");
  const summary = String(body.summary ?? content.slice(0, 80));
  const prompt = String(body.prompt ?? "");
  const completion = String(body.completion ?? content);

  if (!content.trim() && !completion.trim()) {
    return NextResponse.json({ error: "content required" }, { status: 400 });
  }

  try {
    const memory = await persistGeneration({
      prompt: prompt || content,
      completion,
      summary,
    });
    return NextResponse.json({ memory, source: "supermemory" }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
