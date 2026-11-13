"""Diagnostic: does the barcode-only image address work for a sample of our barcodes?"""
import json, sys, time
from collections import Counter
sys.path.insert(0, "tools/price-import")
from probe_images import get, sample
B = "https://images.zoozola.co.il/images/products/"
known = "7290000068138"
for name, url, headers in [
    ("known full", B + f"full/{known}.webp?v=20260605", None),
    ("no version", B + f"full/{known}.webp", None),
    ("from our site", B + f"full/{known}.webp", {"Referer": "https://pirsum-hamonim.com/PriceComparison"}),
    ("thumb", B + f"thumb/{known}.webp", None), ("small", B + f"small/{known}.webp", None),
    ("medium", B + f"medium/{known}.webp", None), ("jpg", B + f"full/{known}.jpg", None)]:
    status, raw = get(url, headers=headers)
    print(f"{name:14} {status} {len(raw)} bytes")
items = sample(200)
hits, sizes, status_count, il, il_hit = 0, [], Counter(), 0, 0
for code, _ in items:
    status, raw = get(B + f"full/{code}.webp", headers={"Referer": "https://pirsum-hamonim.com/PriceComparison"})
    status_count[str(status)] += 1
    israeli = code.startswith("729"); il += israeli
    if status == 200 and len(raw) > 500:
        hits += 1; il_hit += israeli; sizes.append(len(raw))
    time.sleep(0.3)
sizes.sort()
print(json.dumps(dict(sample=len(items), with_image=hits, israeli=il, israeli_with_image=il_hit, http=dict(status_count),
                      median_kb=round(sizes[len(sizes)//2]/1000, 1) if sizes else None,
                      max_kb=round(sizes[-1]/1000, 1) if sizes else None)))
