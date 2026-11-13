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

function subChainText(group) {
  const subs = group.sub_chains || [];
  if (!subs.length) return "";
  const shown = subs.slice(0, 3).map(s => `${s.sub_chain} (${s.stores})`).join(", ");
  return subs.length > 3 ? `${shown} ועוד` : shown;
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
  return (
    <div className="rounded-xl border border-orange-100 bg-orange-50 p-3 text-sm">
      <h4 className="font-bold text-orange-900">{offer.description}</h4>
      <div className="flex flex-wrap gap-2 my-2 items-center">
        {showChain && <span className="rounded bg-white px-2 py-1">{offer.chain_name}</span>}
        {showPrice && <span className="rounded bg-orange-600 text-white px-2 py-1 font-bold">מחיר במבצע: {money(discounted)}</span>}
        {c.ClubID && !/^0(?:\s|$)/.test(c.ClubID) && <span className="rounded bg-white px-2 py-1">לחברי {c.ClubID.replace(/^\d+\s*-\s*/, "")}</span>}
        {isCoupon && <span className="rounded bg-white px-2 py-1">הטבת קופון — אין בהכרח הנחה על המוצר עצמו</span>}
        {(c.IsGiftItem === "1" || item.IsGiftItem === "1") && <span className="rounded bg-white px-2 py-1">מבצע מתנה — לפי התנאים</span>}
        {offer.ends_at && <span>עד {day(offer.ends_at)}</span>}
      </div>
      <div className="text-slate-700 space-y-0.5">
        {minQty > 1 && <p>כמות מינימלית: {qty(item.MinQty)}</p>}
        {Number(item.MaxQty) > 0 && <p>כמות מרבית: {qty(item.MaxQty)}</p>}
        {Number(group.MinPurchaseAmount) > 0 && <p>סכום קנייה מינימלי: {money(group.MinPurchaseAmount)}</p>}
        {offer.total_groups > 1 && <p>המבצע כולל כמה קבוצות מוצרים; יש לעמוד בתנאי השילוב.</p>}
        {c.AdditionalRestrictions && c.AdditionalRestrictions !== "0" && <p>תנאים נוספים: {c.AdditionalRestrictions}</p>}
        {Number(c.RedemptionLimit) > 0 && <p>מגבלת מימוש: {c.RedemptionLimit}</p>}
        {c.Remarks && <p>{c.Remarks}</p>}
        {c.PromotionStartHour && <p>שעות: {c.PromotionStartHour}–{c.PromotionEndHour}</p>}
        {c.PromotionDays && <p>ימי המבצע כפי שפורסמו: {c.PromotionDays}</p>}
      </div>
      <StoreList count={offer.store_count} stores={offer.stores} runId={offer.run_id}
        setNo={offer.item_set} setNo2={offer.promo_set}
        label={`זמין ב־${offer.store_count} סניפים — לרשימה`} />
    </div>
  );
}

export default function ProductCard({ product, inCart, onAdd }) {
  const chains = product.chains || [];
  const offers = mergeOffers(product.offers || []);
  const several = chains.length > 1;
  const cheapest = chains[0];
  const shelfByChain = Object.fromEntries(chains.map(c => [c.chain_id, c.min_price]));
  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="p-4 flex justify-between items-start gap-3 border-b border-slate-100">
        <div>
          <h2 className="font-bold text-slate-900">{product.product_name}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {product.shared_barcode ? "ברקוד" : "קוד מוצר"}: {product.barcode}
            {product.manufacturer && !/^-+$/.test(product.manufacturer) ? " · " + product.manufacturer : ""}
          </p>
          {several && cheapest && (
            <p className="text-sm text-green-700 font-semibold mt-1">הזול ביותר: {money(cheapest.min_price)} ב{cheapest.chain_name}</p>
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
            </h3>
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
                  {subChainText(group) && <p className="text-xs text-slate-500 mt-1">{subChainText(group)}</p>}
                  <StoreList count={group.store_count} stores={group.stores} runId={group.run_id} setNo={group.set_no} />
                </div>
              ))}
            </div>
          </section>
        ))}
        {offers.map((offer, index) => (
          <Offer key={index} offer={offer} shelfPrice={shelfByChain[offer.chain_id]} showChain={several} />
        ))}
        {!!offers.length && (
          <p className="text-xs text-slate-500">המחירים לעיל הם מחירי המדף בקובצי המחירים. מימוש מבצע כפוף לכמות, למועדון וליתר התנאים המפורטים.</p>
        )}
      </div>
    </article>
  );
}
