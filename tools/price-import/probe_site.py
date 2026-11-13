"""Read-only probe: the file list behind the Mishnat Yosef downloads page, and file structure samples."""
import gzip, io, json, re, zipfile
from collections import Counter, defaultdict
from urllib.request import Request, urlopen
def get(url, limit=60_000_000):
    with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0 Pirsum-Hamonim Price Importer/2.0"}), timeout=60) as r:
        return r.read(limit)
rows = json.loads(get("https://list-files.w5871031-kt.workers.dev/"))
print("ROWS", len(rows), "| keys", sorted(rows[0]) if rows else None)
print("first", rows[:2]); print("last", rows[-2:])
print("types", Counter(r.get("type") for r in rows))
kinds = defaultdict(list)
for r in rows:
    m = re.match(r"([A-Za-z]+)(\d{13})?-?(\d+)?-?(\d+)?", r["name"])
    kinds[(m.group(1) if m else "?", m.group(2) if m else None)].append(r)
for (kind, chain), rs in sorted(kinds.items(), key=lambda kv: str(kv[0])):
    dates = sorted(str(r.get("date")) for r in rs)
    stores = sorted({re.sub(r"^[A-Za-z]+\d{13}-", "", r["name"]).split("-")[0] for r in rs})
    print(f"KIND {kind} chain {chain}: {len(rs)} files | dates {dates[0]} .. {dates[-1]} | store ids {stores[:15]} | sample {rs[-1]['name']}")
print("hosts", Counter(re.sub(r"^(https?://[^/]+).*", r"\1", r["url"]) for r in rows))
def show(kind_prefix, chars, pick=-1):
    cand = sorted((r for r in rows if r["name"].lower().startswith(kind_prefix.lower())), key=lambda r: str(r.get("date")))
    if not cand: print("none for", kind_prefix); return
    r = cand[pick]; raw = get(r["url"])
    data = gzip.GzipFile(fileobj=io.BytesIO(raw)).read() if raw[:2] == b"\x1f\x8b" else (zipfile.ZipFile(io.BytesIO(raw)).read(zipfile.ZipFile(io.BytesIO(raw)).namelist()[0]) if raw[:2] == b"PK" else raw)
    for enc in ("utf-8-sig", "utf-16", "cp1255"):
        try: txt = data.decode(enc); break
        except Exception: continue
    flat = re.sub(r">\s+<", "><", txt)
    print("=====", r["name"], r.get("date"), "raw", len(raw), "xml", len(data), enc, "| items", flat.count("<Item>") + flat.count("<Product>") + flat.count("<Promotion>") + flat.count("<Sale>") + flat.count("<Store>"))
    print(flat[:chars]); print("...TAIL...", flat[-250:])
show("Stores", 2600); show("PriceFull", 1700); show("PromoFull", 2600); show("Price7", 900); show("Promo7", 900)
