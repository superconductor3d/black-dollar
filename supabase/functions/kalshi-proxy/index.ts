// Black Dollar Kalshi proxy: forwards already-signed requests to Kalshi.
// The user's private key never leaves their device; only signature headers pass through.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, kalshi-access-key, kalshi-access-signature, kalshi-access-timestamp",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const url = new URL(req.url);
  const path = url.searchParams.get("path") || "";
  if (!path.startsWith("/trade-api/v2/")) {
    return new Response(JSON.stringify({ error: "bad path" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  for (const h of ["kalshi-access-key", "kalshi-access-signature", "kalshi-access-timestamp"]) {
    const v = req.headers.get(h);
    if (v) headers[h.toUpperCase()] = v;
  }
  const r = await fetch("https://api.elections.kalshi.com" + path, {
    method: req.method,
    headers,
    body: req.method === "POST" ? await req.text() : undefined,
  });
  return new Response(await r.text(), { status: r.status, headers: { ...cors, "Content-Type": "application/json" } });
});
