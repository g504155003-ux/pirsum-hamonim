// Read-only price data API (Supabase). The key below is a publishable key meant for browsers.
// Client copy — must stay in sync with base44/shared/priceApi.js (server module, not loadable in the browser).
const API = "https://cjwaywprzeirpiwdocaj.supabase.co/rest/v1/rpc/";
const PUBLIC_KEY = "sb_publishable_ZmWO1jxpFJy60R9OzxA9Kg_RG7h2cHO";
const ENDPOINTS = [
  "price_v2_catalog", "price_v2_total", "price_v2_coverage", "price_v2_stores", "price_v2_set_stores", "price_v2_suggest", "price_v2_categories", "price_v2_site_settings", "price_v2_basket", "price_v2_shopping_list", "price_v2_similar", "price_v2_similar_counts",
];

// A momentary failure (a busy database, a dropped connection) is retried once before the visitor sees an error.
export async function priceRpc(name, body = {}, signal) {
  if (!ENDPOINTS.includes(name)) throw new Error("Unknown price endpoint");
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(API + name, {
        method: "POST", headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" },
        body: JSON.stringify(body), signal
      });
      if (response.ok) return response.json();
      if (attempt >= 1 || (response.status < 500 && response.status !== 429)) {
        const error = new Error("Price service unavailable"); error.final = true; throw error;
      }
    } catch (error) {
      if (error?.final || signal?.aborted || error?.name === "AbortError" || attempt >= 1) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 800));
  }
}