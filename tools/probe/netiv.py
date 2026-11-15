import datetime as dt, re, gzip, io, zipfile, sys
from urllib.request import Request, urlopen
from urllib.parse import urljoin
BASE = "https://app.netiv-hesed.com/"
def get(url, limit=30_000_000):
    r = urlopen(Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"}), timeout=60)
    print("GET", url, r.status, r.headers.get("Content-Type"), r.headers.get("Content-Disposition"), flush=True)
    return r.read(limit)
def unpack(raw):
    if raw[:2] == b"PK":
        z = zipfile.ZipFile(io.BytesIO(raw)); return z.read(z.namelist()[0])
    if raw[:2] == b"\x1f\x8b":
        return gzip.decompress(raw)
    return raw
today = dt.date.today()
for off in range(0, 3):
    day = today - dt.timedelta(days=off)
    try:
        html = get(BASE + "?Date=" + day.isoformat()).decode("utf-8", "replace")
    except Exception as e:
        print("ERR", day, type(e).__name__, e); continue
    hrefs = re.findall(r'href="([^"]+)"', html)
    files = [h for h in hrefs if re.search(r"(?i)(price|promo|stores)", h)]
    kinds = {}
    for h in files:
        m = re.search(r"(?i)(pricefull|promofull|price|promo|stores)", h); kinds[m[1].lower()] = kinds.get(m[1].lower(), 0) + 1
    print("DAY", day, "len", len(html), "links", len(hrefs), "files", len(files), kinds)
    if off == 0:
        print("HTML-HEAD", html[:1500].replace("\n", " "))
        rows = re.findall(r"<tr.*?</tr>", html, re.S)
        print("ROWS", len(rows))
        for r in rows[:4] + rows[-2:]:
            print("ROW", re.sub(r"\s+", " ", r)[:600])
        for form in re.findall(r"<(?:form|select|input)[^>]*>", html)[:15]:
            print("FORM", form[:300])
    if files:
        seen = set()
        for kind in ("stores", "pricefull", "promofull"):
            pick = [h for h in files if kind in h.lower()]
            if not pick or kind in seen: continue
            seen.add(kind)
            for h in pick[:1]:
                print("SAMPLE", kind, h, "of", len(pick))
                try:
                    raw = get(urljoin(BASE, h.replace("&amp;", "&")))
                    data = unpack(raw)
                    print("SIZE", len(raw), len(data), raw[:4])
                    text = data.decode("utf-8", "replace") if data[:2] not in (b"\xff\xfe", b"\xfe\xff") else data.decode("utf-16", "replace")
                    print("XML", re.sub(r"\s+", " ", text[:2500]))
                    if kind != "stores":
                        i = text.find("<Item", 3000); print("XML-MID", re.sub(r"\s+", " ", text[i:i+1500]))
                except Exception as e:
                    print("ERR", type(e).__name__, e)
        names = sorted(re.sub(r".*[=/]", "", h) for h in files)
        print("NAMES", names[:6], names[-6:])
        stores = sorted({m[1] for h in files for m in [re.search(r"\d{13}-(?:\d+-)?(\d+)-\d{8}", h)] if m})
        print("STORE-IDS", len(stores), stores[:60])
        times = sorted(m[1] for h in files for m in [re.search(r"-(\d{12})", h)] if m)
        print("TIMES", times[:3], times[-3:])
