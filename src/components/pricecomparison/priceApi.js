const API = "https://cjwaywprzeirpiwdocaj.supabase.co/rest/v1/rpc/";
const PUBLIC_KEY = "sb_publishable_ZmWO1jxpFJy60R9OzxA9Kg_RG7h2cHO";
export async function priceRpc(name, body = {}, signal) {
  if (!["price_catalog","price_coverage"].includes(name)) throw new Error("Unknown price endpoint");
  const response = await fetch(API + name, {
    method: "POST", headers: { apikey: PUBLIC_KEY, "Content-Type":"application/json" },
    body: JSON.stringify(body), signal
  });
  if (!response.ok) throw new Error("Price service unavailable");
  return response.json();
}
