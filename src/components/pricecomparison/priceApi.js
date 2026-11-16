// Read-only price data API (Supabase). The key below is a publishable key meant for browsers.
const API = "https://cjwaywprzeirpiwdocaj.supabase.co/rest/v1/rpc/";
const PUBLIC_KEY = "sb_publishable_ZmWO1jxpFJy60R9OzxA9Kg_RG7h2cHO";
const ENDPOINTS = [
  "price_v2_catalog", "price_v2_total", "price_v2_coverage", "price_v2_stores", "price_v2_set_stores", "price_v2_suggest", "price_v2_categories",
  "price_catalog", "price_coverage", // previous pilot endpoints, kept until the old tables are removed
];
export async function priceRpc(name, body = {}, signal) {
  if (!ENDPOINTS.includes(name)) throw new Error("Unknown price endpoint");
  const response = await fetch(API + name, {
    method: "POST", headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal
  });
  if (!response.ok) throw new Error("Price service unavailable");
  return response.json();
}
