"""Temporary read-only probe: print structure samples of public source files."""
import gzip, io, re, sys
from urllib.parse import urlencode
sys.path.insert(0, "tools/price-import")
from measure_compression import PORTAL, fetch, listing
html = fetch(PORTAL + "FileObject/UpdateCategory?" + urlencode(dict(catID=5, storeId=0)), 3_000_000).decode("utf-8", "replace")
links = re.findall(r'href="(https://pricesprodpublic[^"]+)"', html)
print("STORE LINKS", len(links), [l.split("?")[0].rsplit("/", 1)[-1] for l in links[:5]])
if links:
    raw = fetch(links[0].replace("&amp;", "&"), 40_000_000)
    xml = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
    print("STORES BYTES", len(xml)); print(xml[:2500].decode("utf-8", "replace")); print("...TAIL..."); print(xml[-600:].decode("utf-8", "replace"))
for kind in ("PromoFull", "PriceFull"):
    f = listing(kind, storeId=12)[0]
    xml = gzip.GzipFile(fileobj=io.BytesIO(fetch(f["url"], 40_000_000))).read().decode("utf-8", "replace")
    print("=====", f["name"], len(xml)); print(xml[:3500])
