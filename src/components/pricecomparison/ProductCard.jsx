import { Check, Plus, Package, Tag, Store, ChevronDown, ShoppingBasket, Barcode, Info } from "lucide-react";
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

  // This is a purely presentational summary; price, promotion eligibility and
  // pack-size comparison continue to be calculated by the existing helpers.
  const featured = cheapest || chains[0] || null;
  const featuredValue = featured ? chainValue(featured, byUnit ? "unit" : "shelf") : null;
  const hasFeaturedPrice = Number.isFinite(featuredValue) && featuredValue > 0;
  const isClosedWeeklySale = featured?.kind === "weekly_sale" && saleClosed(featured);
  const unitLabel = UNIT_LABEL[comparison.unit] || "יחידה";
  const badges = chains.slice(0, 3);

  return (
    <article dir="rtl" className="group overflow-hidden rounded-[24px] border border-[#e9e2dd] bg-white shadow-[0_5px_24px_rgba(60,30,35,0.055)] transition-shadow duration-200 hover:shadow-[0_12px_35px_rgba(60,30,35,0.10)]">
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
          {/* Product image is not in the catalog yet; deliberately use an honest placeholder. */}
          <div className="relative flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-[20px] border border-[#f0e7e2] bg-gradient-to-br from-[#fff5f1] via-[#fffaf7] to-[#f4efe8] sm:h-44 sm:w-40">
            <div className="absolute -top-12 -left-11 h-32 w-32 rounded-full bg-[#f3dfd7]/50" aria-hidden="true" />
            <div className="absolute -bottom-12 -right-10 h-28 w-28 rounded-full bg-[#e8e7dc]/50" aria-hidden="true" />
            <div className="relative flex flex-col items-center gap-2 text-[#a88177]">
              <Package className="h-14 w-14 stroke-[1.15]" aria-hidden="true" />
              <span className="text-[11px] font-medium text-[#aa9188]">תמונת מוצר בקרוב</span>
            </div>
            {!!offers.length && (
              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#a91830] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                <Tag className="h-3 w-3" aria-hidden="true" /> במבצע
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {!!offers.length && (
                <span className="rounded-md bg-[#fff0e7] px-2.5 py-1 text-xs font-bold text-[#a24722]">
                  {offers.length === 1 ? "הטבה זמינה" : String(offers.length) + " הטבות"}
                </span>
              )}
              {featured?.tags?.special_price && (
                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">מחיר מיוחד</span>
              )}
              {isClosedWeeklySale && (
                <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">המכירה נסגרה</span>
              )}
            </div>

            <h2 className="mt-2 text-lg font-extrabold leading-snug tracking-tight text-[#2b2930] sm:text-xl">{product.product_name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {product.manufacturer && !/^-+$/.test(product.manufacturer) && <span>{product.manufacturer}</span>}
              <span className="inline-flex items-center gap-1" dir="rtl">
                <Barcode className="h-3.5 w-3.5" aria-hidden="true" />
                {product.shared_barcode ? "ברקוד" : "קוד מוצר"}: <bdi>{product.barcode}</bdi>
              </span>
              {featured?.pack_qty && (
                <span>אריזה: {packText(featured)}</span>
              )}
            </div>

            {!!kashrut.length && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {kashrut.map(k => (
                  <span key={k.tag} className="rounded-full border border-[#dee8e0] bg-[#f5faf6] px-2.5 py-1 text-[11px] font-semibold text-[#356547]"
                    title={k.source ? "לפי הסימון של " + k.source : undefined}>
                    כשרות{k.source ? " לפי " + k.source : ""}: {k.tag}
                  </span>
                ))}
              </div>
            )}

            {several && byUnit && (
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-amber-800">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                גודלי האריזה שונים בין הרשתות; ההשוואה לפי מחיר ל{unitLabel}.
              </p>
            )}

            {badges.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label="מחירים לפי רשתות">
                {badges.map(c => {
                  const comparable = !comparison.notes[c.chain_id];
                  const value = chainValue(c, byUnit ? "unit" : "shelf");
                  return (
                    <span key={c.chain_id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[#ede8e4] bg-[#faf9f7] px-2.5 py-1.5 text-xs text-slate-700"
                      title={comparison.notes[c.chain_id] || (byUnit ? "מחיר ל" + unitLabel : "מחיר החל מ־")}>
                      <span className="max-w-36 truncate font-medium">{c.chain_name}</span>
                      <span className="font-extrabold text-[#543b3a]">{comparable && Number.isFinite(value) && value > 0 ? money(value) : "לבדיקה"}</span>
                    </span>
                  );
                })}
                {chains.length > 3 && <span className="self-center text-xs text-[#8d2536]">ועוד {chains.length - 3} רשתות</span>}
              </div>
            )}
          </div>

          <div className="flex w-full shrink-0 flex-col justify-between rounded-2xl border border-[#f0e9e2] bg-[#fffdfa] p-4 sm:w-48">
            <div>
              <p className="text-xs font-semibold text-[#746c6b]">
                {isClosedWeeklySale ? "מחיר המכירה האחרונה"
                  : several && cheapest ? (byUnit ? "המחיר הזול ל" + unitLabel : "המחיר הזול בהשוואה")
                  : featured?.promo_price ? "מחיר מבצע" : "מחיר מדף החל מ־"}
              </p>
              {hasFeaturedPrice ? (
                <strong className="mt-1 block whitespace-nowrap text-[29px] font-black leading-tight tracking-tight text-[#8d1730] sm:text-[32px]" dir="ltr">
                  {money(featuredValue)}
                </strong>
              ) : (
                <strong className="mt-2 block text-lg font-bold text-slate-500">מחיר לא זמין</strong>
              )}
              {!!featured && (
                <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold leading-snug text-[#316346]">
                  <Store className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{featured.chain_name}</span>
                </p>
              )}
              {!!featured?.promo_price && !isClosedWeeklySale && (
                <p className="mt-1 text-xs leading-relaxed text-[#8a4b33]">מחיר מבצע{featured.promo_where ? " · " + featured.promo_where : ""}</p>
              )}
            </div>
            <button type="button" onClick={() => onAdd(product)} disabled={inCart}
              className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#85172b] px-3 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#6d0f23] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85172b] disabled:cursor-default disabled:bg-[#e6f2e8] disabled:text-[#286642]">
              {inCart ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              {inCart ? "נוסף לרשימה" : "הוסף לרשימה"}
            </button>
          </div>
        </div>
      </div>

      {/* Preserve the existing complete offer/price/store presentation, only tucked into a disclosure. */}
      <details className="group/details border-t border-[#f0ebe7] bg-[#fffdfb]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-bold text-[#861b32] transition-colors hover:bg-[#fcf5f2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#8d2536] sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2">
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            השוואת מחירים, מבצעים וסניפים
            <span className="rounded-full bg-[#f6edea] px-2 py-0.5 text-xs font-normal text-[#86505a]">{chains.length} רשתות</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200 group-open/details:rotate-180" aria-hidden="true" />
        </summary>

        <div className="space-y-3 border-t border-[#f1ebe7] bg-white p-3 sm:p-5">
          {rows.map((row, index) => {
            const chain = row.chain;
            if (row.kind === "offer") {
              return <Offer key={"o" + index} offer={row.offer} shelfPrice={chain.min_price} showChain />;
            }
            const group = row.group;
            const end = saleEnd(chain);
            return (
              <div key={chain.chain_id + ":" + group.set_no} className="rounded-2xl border border-[#eee7e2] bg-[#faf9f7] p-3.5 sm:p-4">
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <strong className="text-slate-900">{chain.chain_name}</strong>
                  <strong className="text-lg font-extrabold text-[#8d1730]">{money(group.price)}</strong>
                  <span className="text-sm text-slate-600">· {group.store_count} סניפים</span>
                  {Number(group.unit_price) > 0 && product.unit_of_measure && Number(group.unit_price) !== Number(group.price) && (
                    <span className="text-xs text-slate-500">· {money(group.unit_price)} ל־{product.unit_of_measure}</span>
                  )}
                  {byUnit && Number(chain.pack_qty) > 0 && (
                    <span className="text-xs text-slate-600">· {money(Number(group.price) / Number(chain.pack_qty))} ל{UNIT_LABEL[chain.pack_unit]}</span>
                  )}
                  {chain.tags?.special_price && <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs text-amber-900">מחיר מיוחד</span>}
                  {(chain.tags?.notes || []).map(note => (
                    <span key={note} className="rounded-md bg-slate-200 px-2 py-0.5 text-xs text-slate-700">{note}</span>
                  ))}
                </p>
                {chain.kind === "weekly_sale" && (saleClosed(chain)
                  ? <p className="mt-1 text-xs font-semibold text-amber-800">המכירה נסגרה · מחירי המכירה האחרונה ({dateTime(chain.price_time)})</p>
                  : <p className="mt-1 text-xs text-slate-700">מכירה שבועית בהזמנה מראש{end ? " · בתוקף עד יום שלישי " + shortDate(end) : ""}</p>)}
                {row.first && (chain.item_name || chain.pack_qty || comparison.notes[chain.chain_id]) && (
                  <div className="mt-1 space-y-0.5 text-xs text-slate-600">
                    {chain.item_name && <p>ברשת: {chain.item_name}</p>}
                    {chain.pack_qty && (several || chain.kind === "weekly_sale") && (
                      <p>אריזה: {packText(chain)}{chain.unit_price ? " · " + money(chain.unit_price) + " ל" + UNIT_LABEL[chain.pack_unit] : ""}</p>
                    )}
                    {comparison.notes[chain.chain_id] && <p className="text-amber-800">{comparison.notes[chain.chain_id]}</p>}
                  </div>
                )}
                <StoreList count={group.store_count} stores={group.stores} runId={group.run_id} setNo={group.set_no} brand={group.brand} chain={chain.chain_name} />
              </div>
            );
          })}
          {orphanOffers.map((offer, index) => (
            <Offer key={index} offer={offer} shelfPrice={undefined} showChain />
          ))}
          {!!offers.length && (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">המחירים לעיל הם מחירי המדף בקובצי המחירים. מימוש מבצע כפוף לכמות, למועדון וליתר התנאים המפורטים.</p>
          )}
        </div>
      </details>
    </article>
  );
}
