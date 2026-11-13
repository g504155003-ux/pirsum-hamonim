"""Read-only probe of a chain's public downloads page: what does it load and where are the files?"""
import re, sys
from urllib.parse import urljoin
from urllib.request import Request, urlopen
BASE = sys.argv[1]
def get(url, limit=3_000_000):
    try:
        with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0 Pirsum-Hamonim Price Importer/2.0"}), timeout=40) as r:
            return r.status, r.headers.get("content-type", ""), r.read(limit)
    except Exception as error:  # noqa: BLE001
        return getattr(error, "code", 0) or type(error).__name__, "", b""
status, ctype, raw = get(BASE)
html = raw.decode("utf-8", "replace")
print("PAGE", status, ctype, len(html)); print(re.sub(r"\s+", " ", html)[:2500])
assets = sorted(set(re.findall(r'(?:src|href)="([^"]+\.(?:js|json|css|xml|gz|csv))"', html)))
print("ASSETS", assets)
seen = set()
for a in assets:
    if not a.endswith(".js"): continue
    url = urljoin(BASE, a); status, ctype, raw = get(url); js = raw.decode("utf-8", "replace")
    print("=== JS", url, status, len(js))
    for m in sorted(set(re.findall(r'["\'`]((?:https?://|/)[^"\'`\s]{3,160})["\'`]', js))):
        if m not in seen and not m.startswith("/assets") and "w3.org" not in m and "reactjs" not in m:
            seen.add(m); print("   ", m)
    for m in re.finditer(r"(fetch\(|\.gz|\.xml|PriceFull|PromoFull|Stores|7290\d{9}|manifest|index\.json|files\.json)", js):
        s = max(0, m.start() - 120); print("   ctx:", re.sub(r"\s+", " ", js[s:m.start() + 200])); 
        if len(seen) > 400: break
for guess in ("files.json", "index.json", "manifest.json", "api/files", "list.json", "data.json", "files/", "downloads/", "robots.txt", "sitemap.xml"):
    status, ctype, raw = get(urljoin(BASE, guess), 200_000)
    print("GUESS", guess, status, ctype, len(raw), re.sub(r"\s+", " ", raw[:300].decode("utf-8", "replace")))
