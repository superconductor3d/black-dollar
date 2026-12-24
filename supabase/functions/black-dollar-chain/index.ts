// Black Dollar Chain backend: real hash-linked blocks in Supabase.
// Actions: balance, transfer, mine, chain. Not displayed on the site.
import { createClient } from "jsr:@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type, authorization","Access-Control-Allow-Methods":"GET, POST, OPTIONS"};
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const j = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = body.action || new URL(req.url).searchParams.get("action") || "chain";
    if (action === "chain") {
      const { data } = await db.from("bd_blocks").select("*").order("block_no", { ascending: false }).limit(20);
      return j({ blocks: data || [] });
    }
    if (action === "balance") {
      const addr = String(body.address || "");
      const { data } = await db.from("bd_transactions").select("from_addr,to_addr,amount");
      let bal = 0;
      for (const t of data || []) { if (t.to_addr === addr) bal += +t.amount; if (t.from_addr === addr) bal -= +t.amount; }
      return j({ address: addr, balance: bal });
    }
    if (action === "mine" || action === "transfer") {
      const { data: last } = await db.from("bd_blocks").select("*").order("block_no", { ascending: false }).limit(1);
      const prev = last?.[0];
      const blockNo = prev ? prev.block_no + 1 : 0;
      const prevHash = prev ? prev.hash : "0".repeat(64);
      const tx = action === "mine"
        ? { from_addr: "GENESIS", to_addr: String(body.address || "black-dollar"), amount: 50 }
        : { from_addr: String(body.from || ""), to_addr: String(body.to || ""), amount: +body.amount || 0 };
      if (!tx.to_addr || tx.amount <= 0) return j({ error: "bad transaction" }, 400);
      let nonce = 0, hash = "";
      const payload = JSON.stringify(tx);
      while (true) { hash = await sha(blockNo + prevHash + payload + nonce); if (hash.startsWith("0000")) break; nonce++; }
      const { error: be } = await db.from("bd_blocks").insert({ block_no: blockNo, prev_hash: prevHash, hash, nonce, data: tx });
      if (be) return j({ error: be.message }, 500);
      await db.from("bd_transactions").insert({ block_no: blockNo, ...tx });
      return j({ block: blockNo, hash, nonce, tx });
    }
    return j({ error: "unknown action" }, 400);
  } catch (e) { return j({ error: String(e) }, 500); }
});
