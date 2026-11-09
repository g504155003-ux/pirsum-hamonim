// Pure discovery helpers: no Base44 calls, database writes, or guessed download URLs.
import { load } from "cheerio";
const TYPES = ["PriceFull","Price","PromoFull","Promo"];
export function parseFileName(name) {
  const match = /^(PriceFull|Price|PromoFull|Promo)(\d{13})-(\d+)-(\d+)-(\d{8})-(\d{6})\.gz$/i.exec(name);
  if (!match) return null;
  const [,kind,chainId,subChainId,storeId,date,time] = match;
  const type = TYPES.find(t => t.toLowerCase() === kind.toLowerCase());
  const iso = date.slice(0,4)+"-"+date.slice(4,6)+"-"+date.slice(6,8)+"T"+time.slice(0,2)+":"+time.slice(2,4)+":"+time.slice(4,6);
  const parsed = new Date(iso+"Z");
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,19)!==iso) return null;
  // This is a source wall-clock timestamp, not a UTC timestamp.
  return {name,type,chainId,subChainId,storeId,sourceTime:iso,sortTime:date+time};
}
export function discoverFiles(html, pageUrl = "https://prices.shufersal.co.il/") {
  const $ = load(html); const files = new Map();
  $("a[href]").each((_,a) => {
    let url; try { url = new URL($(a).attr("href"),pageUrl); } catch { return; }
    if (url.protocol !== "https:" || url.hostname !== "pricesprodpublic.blob.core.windows.net") return;
    const meta = parseFileName(url.pathname.split("/").pop());
    if (!meta || meta.chainId !== "7290027600007") return;
    // Keep the signed URL only in memory. Identity is the filename, never its signature.
    files.set(meta.name,{...meta,url:url.href});
  });
  return [...files.values()];
}
export function selectLatestFull(files) {
  const newest = new Map();
  for (const file of files) {
    if (!["PriceFull","PromoFull"].includes(file.type)) continue;
    const key = [file.chainId,file.subChainId,file.storeId,file.type].join(":");
    const previous = newest.get(key);
    if (!previous || previous.sortTime < file.sortTime) newest.set(key,file);
  }
  return [...newest.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function planFullImports(files, completedNames = []) {
  const done = new Set(completedNames);
  return selectLatestFull(files).filter(file => !done.has(file.name));
}
export function publicMetadata(file) {
  const {url,...metadata} = file;
  return metadata;
}
