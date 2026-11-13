"""Read-only probe: weekly rhythm and content of the Mishnat Yosef price list."""
import datetime as dt, gzip, io, json, re, sys
from collections import Counter
import xml.etree.ElementTree as ET
from urllib.request import Request, urlopen
sys.path.insert(0, "tools/price-import")
from chain_model import product_key
def get(url):
    with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0 Pirsum-Hamonim Price Importer/2.0"}), timeout=60) as r:
        return r.read(60_000_000)
rows = json.loads(get("https://list-files.w5871031-kt.workers.dev/"))
full = sorted((r for r in rows if r["type"] == "PriceFull"), key=lambda r: r["date"])[-36:]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
prev = None; last_items = None
for r in full:
    try:
        raw = get(r["url"])
        import zipfile
        if raw[:2] == b"PK":
            z = zipfile.ZipFile(io.BytesIO(raw)); raw = z.read(z.namelist()[0])
        elif raw[:2] == b"\x1f\x8b":
            raw = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
        root = ET.fromstring(raw)
    except Exception as error:  # noqa: BLE001
        print("DAY", r["date"][:10], "unreadable:", type(error).__name__, len(raw) if "raw" in dir() else 0, raw[:60] if "raw" in dir() else b""); continue
    items = [(i.findtext("ItemCode"), i.findtext("ItemName"), i.findtext("ItemPrice"), i.findtext("PriceUpdateTime"), i.findtext("ItemType"), i.findtext("ItemStatus")) for i in root.iter("Item")]
    cur = {(c, n): p for c, n, p, *_ in items}
    day = dt.datetime.strptime(r["date"][:10], "%Y-%m-%d")
    if prev is not None:
        added = len(set(cur) - set(prev)); removed = len(set(prev) - set(cur)); changed = sum(1 for k in cur if k in prev and prev[k] != cur[k])
        print(f"DAY {r['date'][:10]} {DAYS[day.weekday()]} items {len(items):4} | added {added:4} removed {removed:4} price-changed {changed:4} | update times {sorted({t[:10] for *_, t, _, _ in items if t})[-2:]}")
    prev = cur; last_items = items
codes = Counter(c for c, *_ in last_items)
dups = {c: n for c, n in codes.items() if n > 1}
print("LATEST items", len(last_items), "distinct codes", len(codes), "codes appearing more than once", len(dups))
shown = 0
for c in dups:
    if shown < 6:
        print("  DUP", c, [(n, p) for cc, n, p, *_ in last_items if cc == c]); shown += 1
tags = Counter(t for _, n, *_ in last_items for t in re.findall(r"\{([^}]*)\}", n or ""))
print("NAME TAGS", tags.most_common(15))
keys = Counter("global" if product_key("5144744100002", c, t)[0] == "" else "local" for c, _, _, _, t, _ in last_items)
print("BARCODES", dict(keys), "| item types", Counter(t for *_, t, _ in last_items), "| status", Counter(s for *_, s in last_items))
print("CODES " + json.dumps(sorted({c.lstrip('0'): float(p) for c, _, p, *_ in last_items}.items())))
print("SAMPLE NAMES", [n for _, n, *_ in last_items[:25]])
