import { NextResponse } from "next/server";
import { checkHealth, getSupermemoryClient, getContainerTag } from "@/lib/supermemory";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const health = await checkHealth();
  if (!health.ok) {
    return NextResponse.json(
      { error: health.error ?? "Supermemory unavailable", health },
      { status: 503 }
    );
  }

  const q = new URL(req.url).searchParams.get("q") ?? undefined;

  try {
    const client = getSupermemoryClient();
    const profile = await client.profile({
      containerTag: getContainerTag(),
      q: q || undefined,
    });
    return NextResponse.json({
      profile: {
        static: profile.profile?.static ?? [],
        dynamic: profile.profile?.dynamic ?? [],
      },
      searchResults: profile.searchResults ?? null,
      source: "supermemory",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
