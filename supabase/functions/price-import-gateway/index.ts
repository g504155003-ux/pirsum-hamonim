import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.1.0";
import { allowedClaims } from "./policy.mjs";

const jwks = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const reply = (data: unknown, status = 200) => Response.json(data, { status });
const MAX_BYTES = 12_000_000;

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
  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES)
    return reply({ error: "payload_too_large" }, 413);
  let body;
  try {
    // Bound streamed requests too; content-length alone is not trustworthy.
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
  // Three explicitly verified branches; bulk expansion requires separate capacity validation.
  const meta = body?.p_meta;
  const branches = ["015:012","002:095","002:096"];
  if (!meta || meta.chain_id !== "7290027600007" ||
      !branches.includes(meta.sub_chain_id+":"+meta.branch_id) || !["PriceFull", "PromoFull"].includes(meta.kind))
    return reply({ error: "outside_pilot_scope" }, 400);
  let rpc: string; let args;
  if (body.action === "status") {
    rpc = "price_import_status"; args = { p_meta: meta };
  } else if (body.action === "import" && Array.isArray(body.p_rows)) {
    rpc = "price_import_full"; args = { p_meta: meta, p_rows: body.p_rows };
  } else { return reply({ error: "invalid_action" }, 400); }
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return reply({ error: "server_configuration" }, 503);
  try {
    const response = await fetch(url + "/rest/v1/rpc/" + rpc, {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify(args), signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => ({}));
      // SQLSTATE is useful to operators; database messages and data are not logged.
      console.error("price_import_rpc_failed", rpc, response.status, failure.code);
      return reply({ error: "database_rejected", code: failure.code || null }, 502);
    }
    return reply(await response.json());
  } catch { return reply({ error: "database_unavailable" }, 503); }
});
