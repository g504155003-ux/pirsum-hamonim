import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.1.0";
import { allowedClaims, CHAINS } from "./policy.mjs";

const jwks = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const reply = (data: unknown, status = 200) => Response.json(data, { status });
const MAX_BYTES = 12_000_000;
const TABLES = ["stores", "products", "chain_items", "product_tags", "sets", "prices", "promotions", "item_attrs", "promo_items"];

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ") || auth.length > 16000) return reply({ error: "unauthorized" }, 401);
  try {
    const { payload } = await jwtVerify(auth.slice(7), jwks, {
      algorithms: ["RS256"], issuer: "https://token.actions.githubusercontent.com",
      audience: "pirsum-hamonim-price-import", maxTokenAge: "10m",
      requiredClaims: ["exp", "iat", "nbf", "sub"], clockTolerance: 5,
    });
    if (!allowedClaims(payload)) return reply({ error: "forbidden" }, 403);
  } catch {
    return reply({ error: "unauthorized" }, 401);
  }
  let body;
  try {
    const reader = req.body?.getReader();
    if (!reader) return reply({ error: "missing_body" }, 400);
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) { await reader.cancel(); return reply({ error: "payload_too_large" }, 413); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch { return reply({ error: "invalid_json" }, 400); }

  let rpc: string; let args: Record<string, unknown>;
  const run = Number.isInteger(body?.run_id) ? body.run_id : null;
  if (body?.action === "begin" && CHAINS.includes(body.chain_id) && typeof body.name === "string") {
    rpc = "price_v2_begin"; args = { p_chain_id: body.chain_id, p_name: body.name.slice(0, 80) };
  } else if (body?.action === "load" && run !== null && TABLES.includes(body.table) && Array.isArray(body.rows)) {
    rpc = "price_v2_load"; args = { p_run: run, p_table: body.table, p_rows: body.rows };
  } else if (body?.action === "finish" && run !== null && body.counts && typeof body.counts === "object") {
    rpc = "price_v2_finish"; args = { p_run: run, p_counts: body.counts, p_summary: body.summary ?? {} };
  } else if (body?.action === "cleanup" && CHAINS.includes(body.chain_id) &&
             [...TABLES, "run_products"].includes(body.table)) {
    rpc = "price_v2_cleanup"; args = { p_chain_id: body.chain_id, p_table: body.table };
  } else if (body?.action === "refresh_categories") {
    rpc = "price_v2_refresh_categories"; args = {};
  } else if (body?.action === "refresh_live") {
    rpc = "price_v2_refresh_live"; args = {};
  } else if (body?.action === "relay_config") {
    rpc = "price_v2_relay_config"; args = {};
  } else if (body?.action === "image_codes") {
    rpc = "price_v2_image_codes"; args = {};
  } else if (body?.action === "images_load" && Array.isArray(body.rows) && typeof body.stamp === "string") {
    rpc = "price_v2_images_load"; args = { p_rows: body.rows, p_stamp: body.stamp };
  } else if (body?.action === "images_finish" && typeof body.stamp === "string") {
    rpc = "price_v2_images_finish"; args = { p_stamp: body.stamp };
  } else { return reply({ error: "invalid_action" }, 400); }

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return reply({ error: "server_configuration" }, 503);
  try {
    const response = await fetch(url + "/rest/v1/rpc/" + rpc, {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify(args), signal: AbortSignal.timeout(110000),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => ({}));
      // SQLSTATE and our own fixed exception text help operators; row data is never logged.
      console.error("price_v2_rpc_failed", rpc, response.status, failure.code);
      return reply({ error: "database_rejected", code: failure.code || null,
                     reason: typeof failure.message === "string" ? failure.message.slice(0, 120) : null }, 502);
    }
    return reply(await response.json());
  } catch { return reply({ error: "database_unavailable" }, 503); }
});
