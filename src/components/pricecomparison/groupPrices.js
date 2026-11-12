// Keep branches together only when their displayed price and offer terms agree.
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") return Object.fromEntries(
    Object.keys(value).sort().map(key => [key, stable(value[key])])
  );
  return value;
}
function promoTerms(promo) {
  const locationFields = new Set(["id", "promo_id", "branch_id", "branch_name", "city", "chain_id", "sub_chain", "created_date", "updated_date", "created_by"]);
  return Object.fromEntries(Object.entries(promo).filter(([key]) => !locationFields.has(key)));
}
export function groupPricesBySubChain(prices = []) {
  const groups = new Map();
  for (const entry of prices) {
    if (typeof entry.price !== "number" || !Number.isFinite(entry.price) || entry.price <= 0) continue;
    const promos = entry.promos || [];
    const signature = [...new Set(promos.map(p => JSON.stringify(stable(promoTerms(p)))))].sort();
    const key = JSON.stringify([entry.chain_id || "", entry.sub_chain || "אחר", entry.price, entry.unit_price ?? null, signature]);
    if (!groups.has(key)) groups.set(key, {
      group_key: key, sub_chain: entry.sub_chain || "אחר",
      price: entry.price, unit_price: entry.unit_price,
      promos: [...new Map(promos.map(p => [JSON.stringify(stable(promoTerms(p))), {...p}])).values()],
      branches: []
    });
    const group = groups.get(key);
    if (!group.branches.some(b => b.branch_id === entry.branch_id)) group.branches.push({
      branch_id: entry.branch_id, branch_name: entry.branch_name,
      name: entry.branch_name, city: entry.city, sub_chain: entry.sub_chain,
      chain_id: entry.chain_id
    });
  }
  return [...groups.values()].map(group => ({
    ...group,
    branches: group.branches.sort((a,b) => (a.branch_name || "").localeCompare(b.branch_name || "", "he"))
  })).sort((a,b) => a.price - b.price || a.group_key.localeCompare(b.group_key));
}
