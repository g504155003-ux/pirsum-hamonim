import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Tag, ShoppingCart, Loader2, Plus, Check } from "lucide-react";
import { addToShoppingList, getShoppingList } from "./ShoppingList";
import { priceRpc } from "@/components/pricecomparison/priceApi";

const PAGE = 20;
const money = value => Number(value).toLocaleString("he-IL",{style:"currency",currency:"ILS"});
const date = value => value ? new Date(value).toLocaleString("he-IL",{timeZone:"Asia/Jerusalem"}) : "טרם עודכן";
const id = p => [p.chain_id,p.item_type,p.barcode].join(":");

function Offer({ offer }) {
  const c = offer.conditions || {};
  const groups = offer.groups || [];
  return <div className="rounded-xl border border-orange-100 bg-orange-50 p-3 text-sm">
    <h4 className="font-bold text-orange-900">{offer.description}</h4>
    <div className="flex flex-wrap gap-2 my-2">
      {c.ClubID && !/^0(?:\s|$)/.test(c.ClubID) && <span className="rounded bg-white px-2 py-1">לחברי {c.ClubID.replace(/^\d+\s*-\s*/,"")}</span>}
      {c.AdditionalIsCoupon === "1" && <span className="rounded bg-white px-2 py-1">הטבת קופון — אין בהכרח הנחה על המוצר עצמו</span>}
      {c.IsGiftItem === "1" && <span className="rounded bg-white px-2 py-1">מבצע מתנה — לפי התנאים</span>}
      <span>עד {date(offer.ends_at)}</span>
    </div>
    {groups.map((g,i)=><div key={i} className="text-slate-700">
      {Number(g.MinPurchaseAmount)>0 && <p>סכום קנייה מינימלי: {money(g.MinPurchaseAmount)}</p>}
      {(g.matching_items || []).map((item,j)=><p key={j}>
        {Number(item.MinQty)>1 && <>כמות מינימלית: {item.MinQty}. </>}
        {Number(item.MaxQty)>0 && <>כמות מרבית: {item.MaxQty}. </>}
        {item.bIsWeighted==="1" && <>מוצר שקיל. </>}
      </p>)}
    </div>)}
    {groups.some(g=>g.total_groups>1) && <p className="mt-1">המבצע כולל כמה קבוצות מוצרים; יש לעמוד בתנאי השילוב.</p>}
    {c.AdditionalRestrictions && c.AdditionalRestrictions !== "0" && <p>תנאים נוספים: {c.AdditionalRestrictions}</p>}
    {Number(c.RedemptionLimit)>0 && <p>מגבלת מימוש: {c.RedemptionLimit}</p>}
    {c.Remarks && <p>{c.Remarks}</p>}
    {c.PromotionStartHour && <p>שעות: {c.PromotionStartHour}–{c.PromotionEndHour}</p>}
    {c.PromotionDays && <p>ימי המבצע כפי שפורסמו: {c.PromotionDays}</p>}
    <details className="mt-2">
      <summary className="cursor-pointer font-semibold text-orange-800">זמין ב־{offer.branches.length} סניפים — לרשימה ולמועד העדכון</summary>
      <ul className="mt-2 space-y-1">{offer.branches.map(b=><li key={b.sub_chain_id+":"+b.branch_id}>
        {b.name}{b.city ? " · "+b.city : ""} — קובץ {date(b.snapshot_time)}
        {b.stale && <strong className="text-amber-800"> · הנתונים לא עודכנו מעל 48 שעות</strong>}
      </li>)}</ul>
    </details>
  </div>;
}

function Product({ product, inCart, onAdd }) {
  const groups = new Map();
  for (const p of product.prices || []) {
    const key = JSON.stringify([p.sub_chain_id,p.price,p.unit_price,p.unit_of_measure]);
    if (!groups.has(key)) groups.set(key,{...p,branches:[]});
    groups.get(key).branches.push(p);
  }
  return <article className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
    <div className="p-4 flex justify-between items-start gap-3 border-b border-slate-100">
      <div><h2 className="font-bold text-slate-900">{product.product_name}</h2><p className="text-xs text-slate-500 mt-1">קוד מוצר: {product.barcode}</p></div>
      <button onClick={()=>onAdd(product)} disabled={inCart} className="shrink-0 flex gap-1 items-center text-sm rounded-lg border px-3 py-2 text-red-700 disabled:text-green-700">
        {inCart ? <Check size={15}/> : <Plus size={15}/>} {inCart ? "ברשימה" : "לרשימה"}
      </button>
    </div>
    <div className="p-4 space-y-3">
      {[...groups.values()].map((g,i)=><details key={i} className="rounded-xl bg-slate-50 p-3">
        <summary className="cursor-pointer">
          <strong>{money(g.price)}</strong> · {g.sub_chain || "שופרסל"} · {g.branches.length} סניפים
          {Number(g.unit_price)>0 && g.unit_of_measure && <span className="text-xs text-slate-500 block mt-1">{money(g.unit_price)} ל־{g.unit_of_measure}</span>}
        </summary>
        <ul className="text-sm mt-2 space-y-2">{g.branches.map(b=><li key={b.branch_id}>
          {b.branch_name} {b.city && "· "+b.city}<span className="text-xs text-slate-500 block">קובץ מחירים: {date(b.snapshot_time)}</span>
          {b.stale && <span className="text-amber-800">לא עודכן מעל 48 שעות</span>}
        </li>)}</ul>
      </details>)}
      {(product.offers || []).map((o,i)=><Offer key={i} offer={o}/>)}
      {!!product.offers?.length && <p className="text-xs text-slate-500">המחירים לעיל הם מחירי המוצר בקובץ המחירים. מימוש מבצע כפוף לכמות, למועדון וליתר התנאים המפורטים.</p>}
    </div>
  </article>;
}

export default function PriceComparison() {
  const [query,setQuery]=useState("");
  const [view,setView]=useState({mode:"promotions",query:"",sub:"",branch:""});
  const [coverage,setCoverage]=useState([]);
  const [rows,setRows]=useState([]);
  const [more,setMore]=useState(false);
  const [offset,setOffset]=useState(0);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [cart,setCart]=useState(()=>getShoppingList().map(p=>p.barcode));
  const [retry,setRetry]=useState(0);
  const request=useRef(0);
  const controller=useRef(null);
  useEffect(()=>{
    const c=new AbortController();
    priceRpc("price_coverage",{},c.signal).then(r=>setCoverage(r.branches || [])).catch(e=>{if(e.name!=="AbortError") setError("לא ניתן לטעון את רשימת הסניפים כרגע.");});
    return ()=>c.abort();
  },[retry]);
  async function load(start,append) {
    const sequence=++request.current;
    controller.current?.abort();
    const c=new AbortController();controller.current=c;
    setLoading(true);setError("");
    try {
      const r=await priceRpc("price_catalog",{p_query:view.query,p_mode:view.mode,p_sub_chain:view.sub,p_branch:view.branch,p_limit:PAGE,p_offset:start},c.signal);
      if(sequence!==request.current) return;
      if(!Array.isArray(r.results)) throw new Error("Invalid response");
      setRows(prev=>append ? [...new Map([...prev,...r.results].map(p=>[id(p),p])).values()] : r.results);
      setOffset(start+r.results.length);setMore(r.has_more===true);
    } catch(e) {
      if(e.name!=="AbortError" && sequence===request.current) setError("לא הצלחנו לטעון את הנתונים. אפשר לנסות שוב.");
    } finally { if(sequence===request.current) setLoading(false); }
  }
  useEffect(()=>{
    setRows([]);setOffset(0);setMore(false);load(0,false);
    return ()=>{request.current++;controller.current?.abort();};
  },[view,retry]);
  const subs=[...new Map(coverage.map(b=>[b.sub_chain_id,b.sub_chain || b.sub_chain_id])).entries()];
  function add(p){addToShoppingList({barcode:p.barcode,product_name:p.product_name});setCart(getShoppingList().map(x=>x.barcode));}
  return <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
    <header className="bg-gradient-to-l from-red-700 to-red-600 text-white">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-black">השוואת מחירים ומבצעים</h1>
        <p className="mt-2 text-red-100">שופרסל · מחיר, תנאי מבצע והסניפים שבהם הוא זמין</p>
        <form onSubmit={e=>{e.preventDefault();if(query.trim().length>=2)setView({...view,mode:"search",query:query.trim()});}} className="mt-5 flex gap-2">
          <input aria-label="חיפוש מוצר" value={query} onChange={e=>setQuery(e.target.value)} placeholder="שם מוצר או ברקוד" className="w-full rounded-xl p-3 text-slate-900" minLength={2}/>
          <button aria-label="חיפוש" disabled={query.trim().length<2} className="bg-white text-red-700 rounded-xl p-3 disabled:opacity-50"><Search/></button>
        </form>
        <div className="flex flex-wrap gap-2 mt-3">
          <select aria-label="תת רשת" value={view.sub} onChange={e=>setView({...view,sub:e.target.value,branch:""})} className="rounded-lg p-2 text-slate-800">
            <option value="">כל הרשתות המחוברות</option>{subs.map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select>
          <select aria-label="סניף" value={view.branch} onChange={e=>setView({...view,branch:e.target.value})} className="rounded-lg p-2 text-slate-800 max-w-full">
            <option value="">כל הסניפים המחוברים</option>{coverage.filter(b=>!view.sub||b.sub_chain_id===view.sub).map(b=><option key={b.sub_chain_id+":"+b.branch_id} value={b.branch_id}>{b.name}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <button onClick={()=>{setQuery("");setView({...view,mode:"promotions",query:""});}} className="flex gap-2 items-center rounded-xl bg-orange-500 px-4 py-2 font-bold"><Tag size={18}/>מוצרים במבצע</button>
          <button onClick={()=>{setQuery("");setView({...view,mode:"branch",query:""});}} className="rounded-xl bg-white/15 px-4 py-2">כל המוצרים</button>
          <Link to="/ShoppingList" className="flex gap-2 items-center rounded-xl bg-white text-red-700 px-4 py-2"><ShoppingCart size={18}/>רשימת קניות ({cart.length})</Link>
        </div>
      </div>
    </header>
    <div className="max-w-4xl mx-auto px-4 py-6">
      <details className="bg-white border rounded-xl p-3 mb-5 text-sm">
        <summary className="cursor-pointer">כיסוי ההשוואה: {coverage.length} סניפים מחוברים — רשימה ומועדי עדכון</summary>
        <p className="my-2 text-slate-500">התוצאות מתייחסות לסניפים המופיעים כאן בלבד. מידע מקבצי שקיפות המחירים של הרשת.</p>
        <ul className="space-y-2 max-h-64 overflow-y-auto">{coverage.map(b=><li key={b.sub_chain_id+":"+b.branch_id}>{b.name} · מחירים: {date(b.price_time)} · מבצעים: {date(b.promo_time)}{b.stale && <strong className="text-amber-800"> · נדרש עדכון</strong>}</li>)}</ul>
      </details>
      <h2 className="text-xl font-bold mb-4">{view.mode==="promotions" ? "מוצרים המשתתפים במבצעים ובהטבות" : view.mode==="search" ? "תוצאות עבור "+view.query : "כל המוצרים"} <span className="text-sm font-normal text-slate-500">({rows.length} מוצגים)</span></h2>
      {error && <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">{error} <button className="underline font-bold" onClick={()=>setRetry(x=>x+1)}>נסה שוב</button></div>}
      <div className="space-y-4">{rows.map(p=><Product key={id(p)} product={p} inCart={cart.includes(p.barcode)} onAdd={add}/>)}</div>
      {loading && <div role="status" className="flex justify-center items-center gap-2 p-8"><Loader2 className="animate-spin"/>טוען נתונים...</div>}
      {!loading && !error && rows.length===0 && <p className="text-center p-10 text-slate-500">לא נמצאו מוצרים מתאימים בסניפים שנבחרו.</p>}
      {!loading && more && <button onClick={()=>load(offset,true)} className="block mx-auto my-6 rounded-xl bg-red-600 text-white px-8 py-3">הצג מוצרים נוספים</button>}
    </div>
  </main>;
}
