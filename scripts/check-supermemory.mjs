/**
 * Preflight: verify Supermemory Local is reachable.
 * Usage: SUPERMEMORY_API_KEY=sm_... node scripts/check-supermemory.mjs
 */
const base =
  process.env.SUPERMEMORY_BASE_URL ||
  process.env.SUPERMEMORY_API_URL ||
  "http://localhost:6767";
const key = process.env.SUPERMEMORY_API_KEY;

if (!key) {
  console.error("✗ SUPERMEMORY_API_KEY is not set");
  console.error("  Start: npx supermemory local");
  console.error("  Then put the sm_ key in .env.local");
  process.exit(1);
}

const url = `${base.replace(/\/$/, "")}/v3/documents`;
const start = Date.now();

try {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ limit: 1, containerTags: ["token_factory"] }),
  });
  const ms = Date.now() - start;
  // list may be POST or GET depending on server; try GET-style if needed
  if (!res.ok) {
    // Fallback: hit root or search
    const res2 = await fetch(base, {
      headers: { Authorization: `Bearer ${key}` },
    });
    console.log(
      res2.ok || res2.status < 500
        ? `✓ Supermemory reachable at ${base} (${ms}ms) status=${res.status}/${res2.status}`
        : `✗ Supermemory error ${res.status} ${res2.status}`
    );
    if (!res2.ok && res2.status >= 500) process.exit(1);
  } else {
    console.log(`✓ Supermemory OK at ${base} (${ms}ms)`);
  }
} catch (e) {
  console.error(`✗ Cannot reach ${base}`);
  console.error(`  ${e instanceof Error ? e.message : e}`);
  console.error("  Run: npx supermemory local");
  process.exit(1);
}
