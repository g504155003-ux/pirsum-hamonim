"""Read-only probe: every name marking used in three months, and quantity fields of this week's list."""
import gzip, io, json, re, zipfile
from collections import Counter, defaultdict
import xml.etree.ElementTree as ET
from urllib.request import Request, urlopen
def get(url):
    with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0 Pirsum-Hamonim Price Importer/2.0"}), timeout=60) as r:
        return r.read(60_000_000)
def xml(url):
    raw = get(url)
    if raw[:2] == b"PK":
        z = zipfile.ZipFile(io.BytesIO(raw)); raw = z.read(z.namelist()[0])
    elif raw[:2] == b"\x1f\x8b":
        raw = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
    return ET.fromstring(raw)
rows = json.loads(get("https://list-files.w5871031-kt.workers.dev/"))
full = sorted((r for r in rows if r["type"] == "PriceFull"), key=lambda r: r["date"])
tags, examples, by_code = Counter(), {}, defaultdict(set)
units, uom = Counter(), Counter()
last = []
for r in full[::2] + full[-1:]:
    try:
        root = xml(r["url"])
    except Exception:  # noqa: BLE001
        continue
    last = []
    for i in root.iter("Item"):
        name, code = i.findtext("ItemName") or "", (i.findtext("ItemCode") or "").lstrip("0")
        for t in re.findall(r"\{([^}]*)\}", name):
            t = t.strip(); by_code[code].add(t)
            if (code, t) not in examples: tags[t] += 1
            examples[(code, t)] = name
        units[i.findtext("UnitQty")] += 1; uom[i.findtext("UnitOfMeasure")] += 1
        last.append([code, i.findtext("ItemPrice"), i.findtext("Quantity"), i.findtext("UnitQty"), i.findtext("UnitOfMeasure"), i.findtext("bIsWeighted"), name[:38]])
print("TAGS (distinct products per tag)", json.dumps(tags.most_common(60), ensure_ascii=False))
shown = Counter()
for (code, t), name in examples.items():
    if shown[t] < 2: shown[t] += 1; print("  EX", t, "|", name)
print("PRODUCTS WITH SEVERAL TAGS", sum(1 for v in by_code.values() if len(v) > 1), list(by_code.items())[:0])
print("UNITQTY", dict(units.most_common(8)), "| UNITOFMEASURE", dict(uom.most_common(8)))
print("ITEMS " + json.dumps([x for x in last if len(x[0]) >= 8], ensure_ascii=False, separators=(",", ":")))
