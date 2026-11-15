import { Check, Plus } from "lucide-react";
import StoreList from "./StoreList";

export const money = value => Number(value).toLocaleString("he-IL", { style: "currency", currency: "ILS" });
export const dateTime = value => value ? new Date(value).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" }) : "טרם עודכן";
const day = value => value ? new Date(value).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" }) : "";

const qty = value => Number(value).toLocaleString("he-IL", { maximumFractionDigits: 2 });

// One product can sit in several item groups of the same promotion; show that promotion once.
function mergeOffers(offers) {
  const merged = new Map();
  for (const offer of offers) {
    const key = [offer.chain_id, offer.promotion_id, offer.promo_set, offer.item_set].join(":");
    const current = merged.get(key);
    if (!current) { merged.set(key, { ...offer }); continue; }
    const a = Number(current.item?.MinQty) || 0, b = Number(offer.item?.MinQty) || 0;
    if (b > a) current.item = offer.item;
  }
  return [...merged.values()];
}

const UNIT_LABEL = { kg: "ק\"ג", l: "ליטר" };
const packText = chain => chain.pack_qty ? `${qty(chain.pack_qty)} ${UNIT_LABEL[chain.pack_unit] || ""}` : "";

// Decide how the chains of one product can be compared fairly.
// Same pack size everywhere: by shelf price. Different pack sizes: by price per kilogram / litre.
// A chain whose pack size is unknown and whose price is far off is shown, but never called the cheapest.
export function compareChains(chains) {
  const sized = chains.filter(c => Number(c.pack_qty) > 0 && c.pack_unit);
  const notes = {};
  let mode = "shelf";
  if (sized.length >= 2) {
    const sameUnit = sized.every(c => c.pack_unit === sized[0].pack_unit);
    const sizes = sized.map(c => Number(c.pack_qty));
    if (sameUnit && Math.max(...sizes) / Math.min(...sizes) > 1.15) mode = "unit";
  }
  const value = c => chainValue(c, mode);
  let comparable = mode === "unit" ? sized : chains.slice();
  if (mode === "unit") {
    for (const c of chains) if (!sized.includes(c)) notes[c.chain_id] = "אין נתוני משקל להשוואה";
  } else if (chains.length >= 2) {
    // without pack sizes, a price several times the others' usually means another pack
    const sorted = chains.map(c => Number(c.min_price)).sort((a, b) => a - b);
    const median = sorted[Math.floor((sorted.length - 1) / 2)];
    comparable = chains.filter(c => {
      const ratio = Number(c.min_price) / median;
      const known = sized.includes(c) && sized.length >= 2;
      if (!known && (ratio > 3 || ratio < 1 / 3)) { notes[c.chain_id] = "ייתכן שגודל האריזה שונה"; return false; }
      return true;
    });
  }
  const ordered = [...comparable].sort((a, b) => value(a) - value(b))
    .concat(chains.filter(c => !comparable.includes(c)));
  return { mode, ordered, notes, cheapest: comparable.length >= 2 ? ordered[0] : null, unit: sized[0]?.pack_unit };
}

// The price a chain is compared by: its promotion price when one applies to a single unit, else the shelf price.
const bestPrice = c => Number(c.best_price ?? c.min_price);
export function chainValue(c, mode) {
  if (mode !== "unit") return bestPrice(c);
  return c.promo_price && Number(c.pack_qty) > 0 ? bestPrice(c) / Number(c.pack_qty) : Number(c.unit_price);
}

const openToAll = c => !c.ClubID || /^0(?:\s|$)/.test(c.ClubID);
// A promotion anyone gets on one unit, with no further condition: only this kind lowers the compared price.
function singleUnitPrice(offer) {
  const c = offer.conditions || {}, item = offer.item || {}, group = offer.group || {};
  const price = Number(item.DiscountedPrice);
  if (!(price > 0) || c.AdditionalIsCoupon === "1" || !openToAll(c) || Number(item.MinQty) > 1) return null;
  if (offer.total_groups > 1 || Number(group.MinPurchaseAmount) > 0) return null;
  return price;
}
// A chain sometimes leaves an older price promotion open after publishing a cheaper one for the very same stores.
// The buyer gets the lower price, so the dearer duplicate is not shown.
function dropSuperseded(offers) {
  const where = o => o.chain_id + "|" + (Array.isArray(o.stores) ? o.stores.map(s => s.store_id).sort().join(",") : o.item_set + ":" + o.promo_set);
  const lowest = new Map();
  for (const o of offers) {
    const price = singleUnitPrice(o);
    if (price && !(lowest.get(where(o)) <= price)) lowest.set(where(o), price);
  }
  return offers.filter(o => { const price = singleUnitPrice(o); return !price || price <= lowest.get(where(o)); });
}
// Within a chain: plain price promotions first (cheapest first), then quantity deals and the rest.
function offersOf(offers, chainId) {
  const rank = o => singleUnitPrice(o) ?? Infinity;
  return offers.filter(o => o.chain_id === chainId).sort((a, b) => rank(a) - rank(b));
}

function withPromoPrices(chains, offers) {
  return chains.map(chain => {
    const mine = offers.filter(o => o.chain_id === chain.chain_id);
    const prices = mine.map(singleUnitPrice).filter(p => p && p < Number(chain.min_price));
    const promo = prices.length ? Math.min(...prices) : null;
    // where that promotion price applies: store names when the lists are short, else a store count
    const at = mine.filter(o => promo && singleUnitPrice(o) === promo);
    const named = at.every(o => Array.isArray(o.stores));
    const names = [...new Set(at.flatMap(o => (o.stores || []).map(s => s.name)))];
    const count = at.reduce((sum, o) => sum + (o.store_count || 0), 0);
    const promo_where = !promo ? "" : named && names.length <= 6 ? names.join(", ") : `${named ? names.length : count} סניפים`;
    return { ...chain, promo_price: promo, promo_where, best_price: promo ?? chain.min_price };
  });
}

// "מוג 3" in a promotion title means "limited to 3"; the limit is shown on its own line, so drop it from the title.
function offerTitle(offer) {
  const text = String(offer.description || "");
  if (!(Number(offer.conditions?.RedemptionLimit) > 0)) return text;
  return text.replace(/(^|\s)מוג(?:בל)?\s*ל?[-־]?\s*\d+\S*(?=\s|$)/g, "$1").replace(/\s{2,}/g, " ").trim() || text;
}

// A weekly sale's list is published towards Friday and stays up until Tuesday: the sale runs to the end of the
// Tuesday that follows the list's time. Times are Israel wall-clock without a zone.
function saleEnd(chain) {
  if (chain.kind !== "weekly_sale" || !chain.price_time) return null;
  const end = new Date(String(chain.price_time).slice(0, 10) + "T23:59:59");
  end.setDate(end.getDate() + (2 - end.getDay() + 7) % 7);
  return end;
}
function saleClosed(chain) {
  const end = saleEnd(chain);
  if (!end) return false;
  const now = new Date(new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jerusalem" }).replace(" ", "T"));
  return now > end;
}
const shortDate = date => `${date.getDate()}.${date.getMonth() + 1}`;

// What an offer costs per unit when it states a price: a plain promotion, or a quantity deal ("4 for 100").
function offerUnitPrice(offer) {
  const item = offer.item || {};
  const price = Number(item.DiscountedPrice), minQty = Number(item.MinQty);
  if (!(price > 0) || offer.conditions?.AdditionalIsCoupon === "1") return null;
  return minQty > 1 ? (Number.isInteger(minQty) ? price / minQty : null) : price;
}

// Every price of every chain as one list, cheapest first: a chain's stores can sit on both sides of another chain.
// Chains that cannot be compared (unknown or different pack) go last; an offer without a stated price sits just
// above its chain's cheapest shelf price.
function priceRows(chains, offers, comparison) {
  const rows = [];
  for (const chain of chains) {
    const comparable = !comparison.notes[chain.chain_id];
    const factor = comparison.mode === "unit" && Number(chain.pack_qty) > 0 ? 1 / Number(chain.pack_qty) : 1;
    const at = price => comparable ? Number(price) * factor : Infinity;
    for (const group of chain.prices) rows.push({ kind: "shelf", chain, group, value: at(group.price), order: 1 });
    for (const offer of offers.filter(o => o.chain_id === chain.chain_id)) {
      const unit = offerUnitPrice(offer);
      rows.push({ kind: "offer", chain, offer, value: at(unit ?? chain.min_price), order: 0 });
    }
  }
  rows.sort((a, b) => (a.value - b.value) || (a.order - b.order));
  const seen = new Set();
  for (const row of rows) {
    if (row.kind !== "shelf" || seen.has(row.chain.chain_id)) continue;
    seen.add(row.chain.chain_id); row.first = true;
  }
  return rows;
}

function Offer({ offer, shelfPrice, showChain }) {
  const c = offer.conditions || {};
  const item = offer.item || {};
  const group = offer.group || {};
  const minQty = Number(item.MinQty);
  const discounted = Number(item.DiscountedPrice);
  const isCoupon = c.AdditionalIsCoupon === "1";
  // The published price is shown only when it is unambiguous: a single unit, cheaper than the shelf price.
  const showPrice = !isCoupon && discounted > 0 && !(minQty > 1) && shelfPrice && discounted < Number(shelfPrice);
  // "3 for 10": the published price is the total for the minimum quantity.
  const bundle = !isCoupon && discounted > 0 && minQty > 1 && Number.isInteger(minQty);
  const bundleSaves = bundle && shelfPrice && discounted < minQty * Number(shelfPrice) - 0.005;
  return (
    <div className="rounded-xl border border-orange-100 bg-orange-50 p-3 text-sm">
      <h4 className="font-bold text-orange-900">{offerTitle(offer)}</h4>
      <div className="flex flex-wrap gap-2 my-2 items-center">
        {showChain && <span className="rounded bg-white px-2 py-1">{offer.chain_name}</span>}
        {showPrice && <span className="rounded bg-orange-600 text-white px-2 py-1 font-bold">מחיר במבצע: {money(discounted)}</span>}
        {bundle && <span className="rounded bg-orange-600 text-white px-2 py-1 font-bold">{minQty} ב־{money(discounted)}</span>}
        {bundle && <span className="rounded bg-white px-2 py-1 font-semibold">{money(discounted / minQty)} ליחידה{bundleSaves ? ` במקום ${money(shelfPrice)}` : ""}</span>}
        {!openToAll(c) && <span className="rounded bg-white px-2 py-1">לחברי {c.ClubID.replace(/^\d+\s*-\s*/, "")}</span>}
        {isCoupon && <span className="rounded bg-white px-2 py-1">הטבת קופון — אין בהכרח הנחה על המוצר עצמו</span>}
        {offer.ends_at && <span>עד {day(offer.ends_at)}</span>}
      </div>
      <div className="text-slate-700 space-y-0.5">
        {minQty > 1 && !bundle && <p>כמות מינימלית: {qty(item.MinQty)}</p>}
        {Number(item.MaxQty) > 0 && <p>כמות מרבית: {qty(item.MaxQty)}</p>}
        {Number(group.MinPurchaseAmount) > 0 && <p>סכום קנייה מינימלי: {money(group.MinPurchaseAmount)}</p>}
        {offer.total_groups > 1 && <p>המבצע כולל כמה קבוצות מוצרים; יש לעמוד בתנאי השילוב.</p>}
        {c.AdditionalRestrictions && c.AdditionalRestrictions !== "0" && <p>תנאים נוספים: {c.AdditionalRestrictions}</p>}
        {Number(c.RedemptionLimit) > 0 && <p>מוגבל ל־{c.RedemptionLimit} במחיר המבצע</p>}
        {c.Remarks && <p>{c.Remarks}</p>}
        {c.PromotionStartHour && <p>שעות: {c.PromotionStartHour}–{c.PromotionEndHour}</p>}
        {c.PromotionDays && <p>ימי המבצע כפי שפורסמו: {c.PromotionDays}</p>}
      </div>
      <StoreList count={offer.store_count} stores={offer.stores} runId={offer.run_id}
        setNo={offer.item_set} setNo2={offer.promo_set} brand={offer.brand} chain={offer.chain_name}
        label={`זמין ב־${offer.store_count} סניפים — לרשימה`} />
    </div>
  );
}

export default function ProductCard({ product, inCart, onAdd }) {
  const offers = dropSuperseded(mergeOffers(product.offers || []));
  const comparison = compareChains(withPromoPrices(product.chains || [], offers));
  const chains = comparison.ordered;
  const several = chains.length > 1;
  const cheapest = comparison.cheapest;
  const byUnit = comparison.mode === "unit";
  const kashrut = product.kashrut || [];
  const shelfByChain = Object.fromEntries(chains.map(c => [c.chain_id, c.min_price]));
  // offers of stores that carry no shelf price for this product (rare) are listed after the chains
  const orphanOffers = offers.filter(o => !(o.chain_id in shelfByChain));
  const rows = priceRows(chains, offers, comparison);
  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="p-4 flex justify-between items-start gap-3 border-b border-slate-100">
        <div>
          <h2 className="font-bold text-slate-900">{product.product_name}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {product.shared_barcode ? "ברקוד" : "קוד מוצר"}: {product.barcode}
            {product.manufacturer && !/^-+$/.test(product.manufacturer) ? " · " + product.manufacturer : ""}
          </p>
          {kashrut.length > 0 && (
            <p className="flex flex-wrap gap-1 mt-1">
              {kashrut.map(k => (
                <span key={k.tag} className="rounded bg-blue-50 border border-blue-100 text-blue-900 text-xs px-2 py-0.5"
                  title={k.source ? `לפי הסימון של ${k.source}` : undefined}>
                  כשרות{k.source ? ` לפי ${k.source}` : ""}: {k.tag}
                </span>
              ))}
            </p>
          )}
          {several && cheapest && (
            <p className="text-sm text-green-700 font-semibold mt-1">
              {byUnit
                ? `הזול ביותר ל${UNIT_LABEL[comparison.unit] || "יחידה"}: ${money(chainValue(cheapest, "unit"))} ב${cheapest.chain_name}`
                : `הזול ביותר: ${money(chainValue(cheapest, "shelf"))} ב${cheapest.chain_name}`}
              {cheapest.promo_price ? ` (מחיר מבצע — ${cheapest.promo_where})` : ""}
            </p>
          )}
          {several && byUnit && (
            <p className="text-xs text-slate-500 mt-0.5">גודל האריזה שונה בין הרשתות, ולכן ההשוואה היא לפי מחיר ל{UNIT_LABEL[comparison.unit] || "יחידה"}.</p>
          )}
        </div>
        <button onClick={() => onAdd(product)} disabled={inCart}
          className="shrink-0 flex gap-1 items-center text-sm rounded-lg border px-3 py-2 text-red-700 disabled:text-green-700">
          {inCart ? <Check size={15} /> : <Plus size={15} />} {inCart ? "ברשימה" : "לרשימה"}
        </button>
      </div>
      <div className="p-4 space-y-4">
        {chains.map(chain => (
          <section key={chain.chain_id}>
            <h3 className="flex flex-wrap items-baseline gap-2 font-bold text-slate-800 mb-2">
              {chain.chain_name}
              <span className="text-sm font-normal text-slate-500">
                {chain.min_price === chain.max_price
                  ? money(chain.min_price)
                  : `${money(chain.min_price)} – ${money(chain.max_price)}`}
              </span>
              {chain.promo_price && <span className="rounded bg-orange-600 text-white text-xs font-normal px-2 py-0.5">במבצע: {money(chain.promo_price)} · {chain.promo_where}</span>}
              {chain.tags?.special_price && <span className="rounded bg-amber-100 text-amber-900 text-xs font-normal px-2 py-0.5">מחיר מיוחד</span>}
              {(chain.tags?.notes || []).map(note => (
                <span key={note} className="rounded bg-slate-100 text-slate-700 text-xs font-normal px-2 py-0.5">{note}</span>
              ))}
            </h3>
            {(chain.kind === "weekly_sale" || chain.item_name || chain.pack_qty || comparison.notes[chain.chain_id]) && (
              <div className="text-xs text-slate-600 mb-2 space-y-0.5">
                {chain.kind === "weekly_sale" && (saleClosed(chain)
                  ? <p className="text-amber-800 font-semibold">המכירה נסגרה · מחירי המכירה האחרונה ({dateTime(chain.price_time)})</p>
                  : <p>מכירה שבועית בהזמנה מראש</p>)}
                {chain.item_name && <p>ברשת: {chain.item_name}</p>}
                {chain.pack_qty && (several || chain.kind === "weekly_sale") && (
                  <p>אריזה: {packText(chain)}{chain.unit_price ? ` · ${money(chain.unit_price)} ל${UNIT_LABEL[chain.pack_unit]}` : ""}</p>
                )}
                {comparison.notes[chain.chain_id] && <p className="text-amber-800">{comparison.notes[chain.chain_id]}</p>}
              </div>
            )}
            {offersOf(offers, chain.chain_id).length > 0 && (
              <div className="space-y-2 mb-2">
                {offersOf(offers, chain.chain_id).map((offer, index) => (
                  <Offer key={index} offer={offer} shelfPrice={chain.min_price} showChain={false} />
                ))}
              </div>
            )}
            <div className="space-y-2">
              {chain.prices.map(group => (
                <div key={group.set_no} className="rounded-xl bg-slate-50 p-3">
                  <p>
                    <strong className="text-lg">{money(group.price)}</strong>
                    <span className="text-slate-700"> · {group.store_count} סניפים</span>
                    {Number(group.unit_price) > 0 && product.unit_of_measure && Number(group.unit_price) !== Number(group.price) && (
                      <span className="text-xs text-slate-500"> · {money(group.unit_price)} ל־{product.unit_of_measure}</span>
                    )}
                  </p>
                  <StoreList count={group.store_count} stores={group.stores} runId={group.run_id} setNo={group.set_no} brand={group.brand} chain={chain.chain_name} />
                </div>
              ))}
            </div>
          </section>
        ))}
        {orphanOffers.map((offer, index) => (
          <Offer key={index} offer={offer} shelfPrice={undefined} showChain />
        ))}
        {!!offers.length && (
          <p className="text-xs text-slate-500">המחירים לעיל הם מחירי המדף בקובצי המחירים. מימוש מבצע כפוף לכמות, למועדון וליתר התנאים המפורטים.</p>
        )}
      </div>
    </article>
  );
}
