import { NextResponse } from "next/server";
import { checkHealth, ensureSeeded, listVault } from "@/lib/supermemory";

export const dynamic = "force-dynamic";

/** POST — idempotent demo seeds into Supermemory */
export async function POST() {
  const health = await checkHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: health.error ?? "Supermemory unavailable", health },
      { status: 503 }
    );
  }

  try {
    const result = await ensureSeeded();
    const memories = await listVault();
    return NextResponse.json({ ...result, memories, source: "supermemory" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
