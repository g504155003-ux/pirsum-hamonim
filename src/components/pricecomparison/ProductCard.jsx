import { useState } from "react";
import { Check, Plus, Package, Tag, ChevronDown, ShoppingBasket, Barcode, TrendingDown, Equal, Layers, Flag } from "lucide-react";
import StoreList from "./StoreList";
import { openFeedback } from "./Feedback";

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

// A chain often publishes the very same promotion several times, once for each group of its stores.
// Those copies (same promotion, same price and terms) are shown once, with all their stores together.
function joinStoreGroups(offers) {
  const joined = new Map();
  for (const o of offers) {
    const c = o.conditions || {}, item = o.item || {};
    const key = [o.chain_id, o.promotion_id, o.description, o.ends_at, item.DiscountedPrice, item.MinQty, item.MaxQty,
      c.ClubID, c.AdditionalIsCoupon, o.total_groups].join("|");
    const part = { stores: Array.isArray(o.stores) ? o.stores : null, runId: o.run_id, setNo: o.item_set, setNo2: o.promo_set };
    const current = joined.get(key);
    if (!current) { joined.set(key, { ...o, parts: [part] }); continue; }
    current.parts.push(part);
    current.store_count = (current.store_count || 0) + (o.store_count || 0);
    current.stores = current.stores && part.stores ? [...current.stores, ...part.stores] : null;
  }
  return [...joined.values()];
}

const UNIT_LABEL = { kg: "ק\"ג", l: "ליטר" };
const packText = chain => chain.pack_qty ? `${qty(chain.pack_qty)} ${UNIT_LABEL[chain.pack_unit] || ""}` : "";

// The price per unit of measure ("100 גרם", "1 ליטר"...) worked out from the pack price and size. The figure the chains
// write in their files is used only when the pack size is unknown: some files give it per gram under a "100 גרם" label.
export function uomPrice(group, chain, uom) {
  const qty = Number(group.pack_qty) > 0 ? Number(group.pack_qty) : Number(chain?.pack_qty);
  const unit = Number(group.pack_qty) > 0 ? group.pack_unit : chain?.pack_unit;
  const price = Number(group.price);
  const text = String(uom || "");
  if (qty > 0 && price > 0 && (unit === "kg" || unit === "l")) {
    if (/100\s*(גרם|גר|מ["״']?ל|מיליליטר)/.test(text)) return Math.round(price / (qty * 10) * 100) / 100;
    if (/(ק["״']?ג|קילו|ליטר)/.test(text)) return Math.round(price / qty * 100) / 100;
    return null;
  }
  return Number(group.unit_price) > 0 ? Number(group.unit_price) : null;
}

// Decide how the chains of one product can be compared fairly.
// Same pack size everywhere: by shelf price. Different pack sizes: by price per kilogram / litre.
// A chain whose pack size is unknown and whose price is far off is shown, but never called the cheapest.
// sameItem: the chains sell one shared barcode, so it is the same pack everywhere and the pack prices are compared
// as they are; a different size in one chain's file is a mistake in that file, not another pack.
export function compareChains(chains, sameItem = false) {
  const sized = chains.filter(c => Number(c.pack_qty) > 0 && c.pack_unit);
  const notes = {};
  let mode = "shelf";
  if (!sameItem && sized.length >= 2) {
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
      const known = !sameItem && sized.includes(c) && sized.length >= 2;
      if (!known && (ratio > 3 || ratio < 1 / 3)) { notes[c.chain_id] = "ייתכן שגודל האריזה שונה"; return false; }
      return true;
    });
  }
  const ordered = [...comparable].sort((a, b) => value(a) - value(b))
    .concat(chains.filter(c => !comparable.includes(c)));
  return { mode, ordered, notes, cheapest: comparable.length >= 2 ? ordered[0] : null, unit: sized[0]?.pack_unit };
}

const KG = "ק\"ג";
// A product merged from the chains' own codes and sold by weight: every chain is compared by its price per kilogram.
// kg_factor turns a price of the chain's cheapest row into a price per kilogram (1 for "per kg", 10 for "per 100 g",
// 1/size for a pack).
function withKg(chains) {
  return chains.map(c => {
    const rows = (c.prices || []).filter(g => Number(g.kg_price) > 0 && Number(g.price) > 0);
    if (!rows.length) return { ...c, kg_min: null, kg_factor: null };
    const best = rows.reduce((a, b) => (Number(b.kg_price) < Number(a.kg_price) ? b : a));
    return { ...c, kg_min: Number(best.kg_price), kg_factor: Number(best.kg_price) / Number(best.price) };
  });
}
function compareKg(chains) {
  const notes = {};
  for (const c of chains) if (!(c.kg_min > 0)) notes[c.chain_id] = "ייתכן שהיחידה שונה — לא נכלל בהשוואה";
  const comparable = chains.filter(c => !notes[c.chain_id]);
  const ordered = [...comparable].sort((a, b) => chainValue(a, "kg") - chainValue(b, "kg"))
    .concat(chains.filter(c => notes[c.chain_id]));
  return { mode: "kg", ordered, notes, cheapest: comparable.length >= 2 ? ordered[0] : null, unit: "kg" };
}
// How one chain actually sells a merged product.
function sellText(group) {
  const kg = Number(group.kg_price);
  if (group.weighted) {
    if (!(kg > 0)) return "נמכר במשקל" + (group.uom ? " · יחידת מידה: " + group.uom : "");
    return Math.abs(kg - Number(group.price)) > 0.005 ? `נמכר במשקל · ${money(kg)} ל${KG}` : `נמכר במשקל · המחיר הוא ל${KG}`;
  }
  if (group.pack_unit === "kg" && Number(group.pack_qty) > 0) return `באריזה של ${qty(group.pack_qty)} ${KG}` + (kg > 0 ? ` · ${money(kg)} ל${KG}` : "");
  return "נמכר ליחידה";
}

// The price a chain is compared by: its promotion price when one applies to a single unit, else the shelf price.
const bestPrice = c => Number(c.best_price ?? c.min_price);
export function chainValue(c, mode) {
  if (mode === "kg") {
    if (!(c.kg_min > 0)) return Infinity;
    return c.promo_price ? Math.min(c.kg_min, Number(c.promo_price) * c.kg_factor) : c.kg_min;
  }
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

// A chain often publishes the same price for several groups of stores (the groups differ in other columns of
// its file); those are shown as one row with all their stores. For merged products the item and its sale unit count too.
function joinPriceGroups(prices, merged) {
  const joined = new Map();
  for (const g of prices || []) {
    const key = [Number(g.price), g.brand || "", merged ? [g.item_name, g.weighted, g.uom, g.kg_price].join("~") : ""].join("|");
    const part = { stores: Array.isArray(g.stores) ? g.stores : null, runId: g.run_id, setNo: g.set_no };
    const current = joined.get(key);
    if (!current) { joined.set(key, { ...g, parts: [part] }); continue; }
    current.parts.push(part);
    current.store_count = (Number(current.store_count) || 0) + (Number(g.store_count) || 0);
    current.stores = current.stores && part.stores ? [...current.stores, ...part.stores] : null;
  }
  return [...joined.values()];
}

// Every price of every chain as one list, cheapest first: a chain's stores can sit on both sides of another chain.
// Chains that cannot be compared (unknown or different pack) go last; an offer without a stated price sits just
// above its chain's cheapest shelf price.
function priceRows(chains, offers, comparison, merged = false) {
  const rows = [];
  for (const chain of chains) {
    const comparable = !comparison.notes[chain.chain_id];
    const kgMode = comparison.mode === "kg";
    const factor = comparison.mode === "unit" && Number(chain.pack_qty) > 0 ? 1 / Number(chain.pack_qty) : 1;
    const at = price => comparable ? Number(price) * factor : Infinity;
    for (const group of joinPriceGroups(chain.prices, merged)) {
      const value = kgMode ? (comparable && Number(group.kg_price) > 0 ? Number(group.kg_price) : Infinity) : at(group.price);
      rows.push({ kind: "shelf", chain, group, value, order: 1 });
    }
    for (const offer of offers.filter(o => o.chain_id === chain.chain_id)) {
      const unit = offerUnitPrice(offer);
      const value = kgMode ? (comparable ? (unit ? unit * chain.kg_factor : chain.kg_min) : Infinity) : at(unit ?? chain.min_price);
      rows.push({ kind: "offer", chain, offer, value, order: 0 });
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
        parts={offer.parts && offer.parts.length > 1 ? offer.parts : null}
        label={`זמין ב־${offer.store_count} סניפים — לרשימה`} />
    </div>
  );
}

// Product photos, in the order they are tried: Open Food Facts (free to show, with credit; the site owner's first choice),
// then Rami Levy's image server by barcode for products Rami Levy sells. A photo that fails to load moves on to the next,
// and in the end to the placeholder. images: { off, rami } are the site switches.
const RAMI_LEVY = "7290058140886";
function productImages(product, images) {
  const list = [];
  if (images?.off && product.image_url) list.push({ url: product.image_url, credit: "Open Food Facts" });
  const code = String(product.barcode ?? "").trim();
  const soldByRamiLevy = (product.chains || []).some(c => String(c.chain_id).split(":")[0] === RAMI_LEVY);
  if (images?.rami && !product.merge && /^\d{6,14}$/.test(code) && soldByRamiLevy) {
    list.push({ url: `https://img.rami-levy.co.il/product/${code}/small.jpg`, credit: "רמי לוי" });
  }
  return list;
}

// The gap between the cheapest and the dearest chain the card compares, by the same measure it compares by.
function priceGap(comparison) {
  const values = comparison.ordered.filter(c => !comparison.notes[c.chain_id])
    .map(c => chainValue(c, comparison.mode)).filter(v => Number.isFinite(v) && v > 0);
  if (values.length < 2) return null;
  const low = Math.min(...values), high = Math.max(...values);
  if (high - low < 0.005) return { amount: 0, percent: 0, chains: values.length };
  return { amount: high - low, percent: Math.round((high - low) / high * 100), chains: values.length };
}

export default function ProductCard({ product, inCart, onAdd, onOpen, compare = [], images = null, similar, onSimilar }) {
  const merge = product.merge || null;
  const other = merge?.other || null;
  const kgMode = merge?.kind === "weight";
  // "compare": the chains the visitor chose to compare between (empty = all); this card can still show them all.
  const [showAll, setShowAll] = useState(false);
  const [imageTry, setImageTry] = useState(0);
  const image = productImages(product, images)[imageTry] || null;
  const limited = compare.length > 0 && !showAll;
  const allChains = product.chains || [];
  const sourceChains = limited ? allChains.filter(c => compare.includes(c.chain_id)) : allChains;
  const hiddenChains = allChains.length - sourceChains.length;
  const allOffers = joinStoreGroups(dropSuperseded(mergeOffers(product.offers || [])));
  const offers = limited ? allOffers.filter(o => compare.includes(o.chain_id)) : allOffers;
  const priced = withPromoPrices(sourceChains, offers);
  const comparison = kgMode ? compareKg(withKg(priced)) : compareChains(priced, !!product.shared_barcode && !merge);
  const chains = comparison.ordered;
  const several = chains.length > 1;
  const cheapest = comparison.cheapest;
  const byUnit = comparison.mode === "unit";
  const kashrut = product.kashrut || [];
  const shelfByChain = Object.fromEntries(chains.map(c => [c.chain_id, c.min_price]));
  const orphanOffers = offers.filter(o => !(o.chain_id in shelfByChain));
  const rows = priceRows(chains, offers, comparison, !!merge);
  const featured = cheapest || chains[0] || null;
  // The highlighted price is for the actual package, not a normalized kg/liter price.
  const featuredValue = !featured ? null : kgMode && featured.kg_min > 0 ? chainValue(featured, "kg") : Number(featured.best_price ?? featured.min_price);
  const hasFeaturedPrice = Number.isFinite(featuredValue) && featuredValue > 0;
  const unitPrice = featured && byUnit && !comparison.notes[featured.chain_id] ? chainValue(featured, "unit") : null;
  const hasUnitPrice = Number.isFinite(unitPrice) && unitPrice > 0;
  const isClosedWeeklySale = featured?.kind === "weekly_sale" && saleClosed(featured);
  const unitLabel = UNIT_LABEL[comparison.unit] || "יחידה";
  const isSimplePromo = !!featured?.promo_price && Number(featured.promo_price) < Number(featured.min_price);
  const title = String(product.product_name || "מוצר ללא שם");
  const gap = priceGap(comparison);
  const gapUnit = comparison.mode === "kg" ? " לק\"ג" : byUnit ? " ל" + (UNIT_LABEL[comparison.unit] || "יחידה") : "";
  const otherChains = chains.filter(c => !comparison.notes[c.chain_id]).slice(0, 2);

  return (
    <article dir="rtl" className="flex h-full min-w-0 flex-col overflow-hidden rounded-[24px] border border-[#dde6f0] bg-white shadow-[0_4px_15px_rgba(17,69,122,.07)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9fbad8] hover:shadow-[0_12px_30px_rgba(17,69,122,.12)]">
      {/* Future barcode imagery will use this fixed image area, without changing the card layout. */}
      <div className="relative flex aspect-[1.9/1] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef3f9] via-[#f7f9fc] to-[#e6eef7]">
        <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#dbe5f1]/60" aria-hidden="true" />
        <div className="absolute -bottom-16 -left-9 h-40 w-40 rounded-full bg-[#e6eef7]/45" aria-hidden="true" />
        {image ? (
          <>
            <img key={image.url} src={image.url} alt={title} loading="lazy" decoding="async" referrerPolicy="no-referrer"
              onError={() => setImageTry(t => t + 1)}
              className="relative h-full w-full object-contain p-3 mix-blend-multiply" />
            <span className="absolute bottom-1.5 left-2 text-[9px] text-slate-400" dir="rtl">תמונה: {image.credit}</span>
          </>
        ) : (
          <div className="relative flex flex-col items-center gap-1.5 text-[#8ea4bd]">
            <Package className="h-14 w-14 stroke-[1.1]" aria-hidden="true" />
            <span className="text-[11px] font-medium">תמונת מוצר תוצג כאן</span>
          </div>
        )}
        {!!offers.length && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#fbc403] px-3 py-1.5 text-xs font-extrabold text-[#11457a] shadow-sm">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" /> מבצע
          </span>
        )}
        {isClosedWeeklySale && (
          <span className="absolute bottom-3 right-3 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">המכירה נסגרה</span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <div className="min-h-[75px]">
          <h2 className="line-clamp-2 text-center text-[17px] font-extrabold leading-snug text-[#11457a]" title={title}>{title}</h2>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-slate-600">
            {product.manufacturer && !/^-+$/.test(product.manufacturer) && <span>{product.manufacturer}</span>}
            {!!featured?.pack_qty && !merge && <span>{packText(featured)}</span>}
            {merge && <span>{kgMode ? "השוואה לפי מחיר לק\"ג" : "השוואה לפי מחיר ליחידה"} · {chains.length} רשתות</span>}
          </div>
          {!merge && product.barcode != null && String(product.barcode).trim() !== "" && (
            <p className="mt-1 flex items-center justify-start gap-1 text-start text-xs text-slate-500">
              <Barcode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {product.shared_barcode ? "ברקוד" : "קוד מוצר"}: <bdi dir="ltr">{product.barcode}</bdi>
            </p>
          )}
        </div>

        {!!kashrut.length && (
          <div className="mb-2 mt-1 flex flex-wrap justify-center gap-1">
            {kashrut.slice(0, 2).map(k => (
              <span key={k.tag} title={k.source ? "לפי הסימון של " + k.source : undefined}
                className="max-w-full truncate rounded-full border border-[#dce7de] bg-[#f4faf5] px-2 py-0.5 text-[10px] font-semibold text-[#356348]">
                כשרות{k.source ? " לפי " + k.source : ""}: {k.tag}
              </span>
            ))}
            {kashrut.length > 2 && <span className="text-[10px] text-slate-500">ועוד {kashrut.length - 2}</span>}
          </div>
        )}

        <div className="mt-auto">
          <div className="mt-3 flex items-end justify-between gap-2 rounded-2xl bg-[#F3F8F7] px-4 py-3.5">
            <div className="min-w-0">
              <p className="mb-1 text-xs font-medium text-[#5b7593]">
                {kgMode && featured?.kg_min > 0 ? "מחיר לק\"ג החל מ־" : merge ? "מחיר ליחידה החל מ־" : isClosedWeeklySale ? "מחיר האריזה במכירה האחרונה" : isSimplePromo ? "מחיר האריזה במבצע" : "מחיר האריזה החל מ־"}
              </p>
              {hasFeaturedPrice ? (
                <strong className="block whitespace-nowrap text-[32px] font-black leading-none tracking-tight text-[#0E2A2F]" dir="ltr">
                  {money(featuredValue)}
                </strong>
              ) : <strong className="text-base font-bold text-slate-500">מחיר לא זמין</strong>}
              {hasUnitPrice && <p className="mt-1 text-xs font-semibold text-slate-600">{money(unitPrice)} ל{unitLabel}</p>}
            </div>
            {!!featured && isSimplePromo && !byUnit && !kgMode && (
              <div className="text-left">
                <span className="text-[11px] text-slate-500">מחיר מדף</span>
                <span className="block text-sm text-slate-500 line-through">{money(featured.min_price)}</span>
              </div>
            )}
          </div>

          {!!featured && (
            <div className="mt-3 flex items-center justify-center gap-1 rounded-xl bg-[#E6F6F3] px-3 py-2 text-center text-xs font-bold text-[#0B6F62]">
              <ShoppingBasket className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                {isClosedWeeklySale ? "מכירה קודמת: " : several && cheapest ? (kgMode ? "הזול ביותר לק\"ג: " : byUnit ? "הזול ביותר ל" + unitLabel + ": " : "המחיר הזול ביותר: ") : "מחיר ברשת: "}
                {featured.chain_name}
              </span>
            </div>
          )}

          {gap && gap.amount > 0 && (
            <div className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-[#9fd0a6] bg-[#f1f9ef] px-2.5 py-2 text-center text-[13px] leading-snug text-[#1f5a2a] shadow-[0_1px_0_rgba(25,107,52,.08)]">
              <TrendingDown className="h-4 w-4 shrink-0 text-[#196b34]" aria-hidden="true" />
              <span className="min-w-0">
                הזולה ביותר זולה ב־<strong className="whitespace-nowrap text-[15px] font-black text-[#196b34]">{money(gap.amount)}{gapUnit}</strong>{" "}
                <strong className="inline-block whitespace-nowrap rounded-full bg-[#196b34] px-2 py-0.5 text-[12px] font-extrabold text-white">{gap.percent}%</strong>{" "}
                מהיקרה ביותר
              </span>
            </div>
          )}
          {gap && gap.amount === 0 && (
            <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-center text-[12px] font-semibold text-slate-600">
              <Equal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              המחיר זהה בכל {gap.chains} הרשתות שבהשוואה
            </div>
          )}
          {limited && !sourceChains.length && (
            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-center text-[12px] text-amber-900">
              המוצר לא נמכר ברשתות שנבחרו להשוואה.
              <button type="button" onClick={() => setShowAll(true)} className="mt-1 block w-full font-bold text-[#0B6F62] underline">הצגת כל הרשתות</button>
            </div>
          )}
          {limited && !!sourceChains.length && hiddenChains > 0 && (
            <p className="mt-1 text-center text-[11px] text-slate-500">
              השוואה בין {sourceChains.length} מתוך {allChains.length} הרשתות שמוכרות את המוצר ·{" "}
              <button type="button" onClick={() => setShowAll(true)} className="font-semibold text-[#0B6F62] underline">הצגת כולן</button>
            </p>
          )}
          {showAll && compare.length > 0 && (
            <p className="mt-1 text-center text-[11px] text-slate-500">
              מוצגות כל הרשתות ·{" "}
              <button type="button" onClick={() => setShowAll(false)} className="font-semibold text-[#0B6F62] underline">רק הרשתות שנבחרו</button>
            </p>
          )}
          {featured?.promo_where && isSimplePromo && !isClosedWeeklySale && (
            <p className="mt-1.5 text-center text-[11px] leading-snug text-[#5b7593]">המבצע תקף: {featured.promo_where}</p>
          )}
          {several && byUnit && (
            <p className="mt-1.5 text-center text-[11px] leading-snug text-amber-800">השוואת הרשתות לפי מחיר ל{unitLabel} בגלל אריזות בגדלים שונים; המחירים הגדולים הם מחירי האריזות</p>
          )}

          {several && (
            <div className="mt-2 space-y-1 rounded-lg border border-[#e6eef7] bg-[#f7f9fc] px-2.5 py-2">
              {otherChains.map(c => {
                const v = kgMode ? chainValue(c, "kg") : Number(c.best_price ?? c.min_price);
                const unit = byUnit ? chainValue(c, "unit") : null;
                return <div key={c.chain_id} className="flex items-baseline justify-between gap-2 text-xs text-slate-700">
                  <span className="min-w-0 truncate">{c.chain_name}</span>
                  <span className="shrink-0 text-left font-bold">{Number.isFinite(v) && v > 0 ? money(v) : "—"}{kgMode && Number.isFinite(v) && <small className="font-normal text-slate-500"> לק"ג</small>}{byUnit && Number.isFinite(unit) && unit > 0 && <small className="block font-normal text-slate-500">{money(unit)} ל{unitLabel}</small>}</span>
                </div>;
              })}
              {chains.length > 2 && <p className="text-center text-[11px] text-[#11457a]">ועוד {chains.length - 2} רשתות בהשוואה</p>}
            </div>
          )}

          {other && (
            <div className="mt-2 rounded-lg border border-sky-100 bg-sky-50 px-2.5 py-2 text-center text-[11px] leading-snug text-sky-900">
              {kgMode
                ? `ב־${other.chains} רשתות נוספות המוצר נמכר ליחידה, בלי משקל, ולכן הוא מושווה בכרטיס נפרד.`
                : `ב־${other.chains} רשתות נוספות המוצר נמכר במשקל, ולכן הוא מושווה לפי ק"ג בכרטיס נפרד.`}
              {onOpen && (
                <button type="button" onClick={() => onOpen(other)} className="mt-1 block w-full font-bold text-[#11457a] underline hover:text-[#0a2c52]">
                  {kgMode ? "להשוואת המחירים ליחידה ←" : "להשוואת המחירים לק\"ג ←"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto px-4 pb-4">
        <details className="group/details">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 py-2.5 text-center text-[13px] font-bold text-[#11457a] hover:text-[#3a6ea5] [&::-webkit-details-marker]:hidden">
            השוואת מחירים וסניפים
            <ChevronDown className="h-4 w-4 transition-transform group-open/details:rotate-180" aria-hidden="true" />
          </summary>
          <div className="mb-3 max-h-[400px] space-y-2 overflow-y-auto rounded-xl border border-[#dde6f0] bg-[#f7f9fc] p-2">
            {rows.map((row, index) => {
              const chain = row.chain;
              if (row.kind === "offer") {
                return <Offer key={"o" + index} offer={row.offer} shelfPrice={chain.min_price} showChain />;
              }
              const group = row.group;
              const end = saleEnd(chain);
              return (
                <div key={chain.chain_id + ":" + group.set_no} className="rounded-lg border border-[#dde6f0] bg-white p-2.5">
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <strong className="text-sm text-slate-900">{chain.chain_name}</strong>
                    <strong className="text-base font-extrabold text-[#196b34]">{money(group.price)}</strong>
                    <span className="text-xs text-slate-600">{group.store_count} סניפים</span>
                    {(() => {
                      const v = uomPrice(group, chain, product.unit_of_measure);
                      return v > 0 && v !== Number(group.price) && <span className="text-[11px] text-slate-500">{money(v)} ל־{product.unit_of_measure}</span>;
                    })()}
                    {byUnit && Number(chain.pack_qty) > 0 && (
                      <span className="text-[11px] text-slate-600">{money(Number(group.price) / Number(chain.pack_qty))} ל{UNIT_LABEL[chain.pack_unit]}</span>
                    )}
                    {merge && <span className="text-[11px] text-slate-600">{sellText(group)}</span>}
                    {chain.tags?.special_price && <span className="rounded bg-amber-100 px-1.5 text-[11px] text-amber-900">מחיר מיוחד</span>}
                    {(chain.tags?.notes || []).map(note => <span key={note} className="rounded bg-slate-100 px-1.5 text-[11px] text-slate-700">{note}</span>)}
                  </p>
                  {chain.kind === "weekly_sale" && (saleClosed(chain)
                    ? <p className="mt-1 text-xs font-semibold text-amber-800">המכירה נסגרה · מחירי המכירה האחרונה ({dateTime(chain.price_time)})</p>
                    : <p className="mt-1 text-xs text-slate-700">מכירה שבועית בהזמנה מראש{end ? " · בתוקף עד יום שלישי " + shortDate(end) : ""}</p>)}
                  {merge && group.item_name && <p className="mt-1 text-[11px] text-slate-600">ברשת: {group.item_name}</p>}
                  {row.first && ((!merge && chain.item_name) || (!merge && chain.pack_qty) || comparison.notes[chain.chain_id]) && (
                    <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
                      {!merge && chain.item_name && <p>ברשת: {chain.item_name}</p>}
                      {!merge && chain.pack_qty && (several || chain.kind === "weekly_sale") && <p>אריזה: {packText(chain)}{chain.unit_price ? " · " + money(chain.unit_price) + " ל" + UNIT_LABEL[chain.pack_unit] : ""}</p>}
                      {comparison.notes[chain.chain_id] && <p className="text-amber-800">{comparison.notes[chain.chain_id]}</p>}
                    </div>
                  )}
                  <StoreList count={group.store_count} stores={group.stores} runId={group.run_id} setNo={group.set_no} brand={group.brand} chain={chain.chain_name}
                    parts={group.parts && group.parts.length > 1 ? group.parts : null} />
                </div>
              );
            })}
            {orphanOffers.map((offer, index) => <Offer key={index} offer={offer} shelfPrice={undefined} showChain />)}
            {!!offers.length && <p className="text-[11px] leading-relaxed text-slate-600">מחירי המדף הם לפי קובצי הרשתות. מימוש מבצע כפוף לכמות, למועדון ולתנאים המפורטים.</p>}
            {!!kashrut.length && <div className="border-t border-[#dde6f0] pt-2 text-[11px] text-slate-700">כשרויות: {kashrut.map(k => k.tag).join(" · ")}</div>}
            {merge
              ? <p className="text-center text-[11px] text-slate-400">איחוד של מוצרים שלכל רשת קוד משלה</p>
              : <p className="flex items-center justify-center gap-1 text-[11px] text-slate-400"><Barcode className="h-3 w-3" /> {product.shared_barcode ? "ברקוד" : "קוד מוצר"}: <bdi>{product.barcode}</bdi></p>}
            <button type="button" onClick={() => openFeedback({ product })}
              className="mx-auto flex items-center gap-1 text-[11px] font-semibold text-slate-500 underline underline-offset-2 hover:text-[#11457a]">
              <Flag className="h-3 w-3" aria-hidden="true" /> דווחו על טעות במוצר זה
            </button>
          </div>
        </details>
        <button type="button" onClick={() => onAdd(product)} disabled={inCart}
          className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl ds-btn-clouds bg-[#11457a] px-3 py-2.5 text-[14px] font-extrabold text-white shadow-sm transition-colors  disabled:cursor-default disabled:from-[#e6f2e7] disabled:to-[#e6f2e7] disabled:text-[#286642]">
          {inCart ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {inCart ? "נוסף לרשימה" : "הוספה לרשימה"}
        </button>
        {onSimilar && !(similar && similar.same + similar.alt === 0) && (
          <button type="button" onClick={() => onSimilar(product)}
            className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#BFE3DC] bg-white px-3 py-2 text-[13px] font-bold text-[#0B6F62] transition-colors hover:bg-[#E6F6F3]">
            <Layers className="h-4 w-4" aria-hidden="true" />
            מוצרים דומים{similar ? ` (${similar.same + similar.alt})` : ""}
          </button>
        )}
      </div>
    </article>
  );
}