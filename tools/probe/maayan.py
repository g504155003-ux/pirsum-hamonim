import json, re, gzip, io, zipfile, http.cookiejar
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPCookieProcessor
BASE = "http://maayan2000.binaprojects.com/"
op = build_opener(HTTPCookieProcessor(http.cookiejar.CookieJar()))
H = {"User-Agent": "Pirsum-Hamonim Price Importer/2.0"}
def get(url, limit=40_000_000):
    r = op.open(Request(url, headers=H), timeout=60)
    print("GET", url[:140], r.status, r.headers.get("Content-Type"), flush=True)
    return r.read(limit)
try:
    get(BASE + "Main.aspx", 300000)
except Exception as e:
    print("MAIN ERR", type(e).__name__, e)
rows = []
for ft in (0,):
    q = urlencode({"_": "7290058159628", "wReshet": "הכל", "WFileType": ft, "WDate": "", "WStore": ""})
    try:
        raw = get(BASE + "MainIO_Hok.aspx?" + q)
        rows = json.loads(raw)
    except Exception as e:
        print("LIST ERR", type(e).__name__, e, raw[:300] if 'raw' in dir() else '')
print("ROWS", len(rows)); print(json.dumps(rows[:3], ensure_ascii=False))
names = [r.get("FileNm", "") for r in rows]
kinds = {}
for n in names:
    m = re.match(r"(?i)(pricefull|promofull|price|promo|stores)", n); k = m[1].lower() if m else n[:10]; kinds[k] = kinds.get(k, 0) + 1
print("KINDS", kinds); print("DATES", sorted({r.get("DateFile") for r in rows})[:3], sorted({r.get("DateFile") for r in rows})[-3:])
print("SAMPLE NAMES", sorted(names)[:5], sorted(names)[-5:])
for kind in ("stores", "pricefull", "promofull"):
    pick = [n for n in names if n.lower().startswith(kind)]
    if not pick: continue
    n = sorted(pick)[-1]
    try:
        sp = json.loads(get(BASE + "Download.aspx?FileNm=" + n))
        print("SPATH", sp)
        raw = get(sp[0]["SPath"])
        if raw[:2] == b"PK":
            z = zipfile.ZipFile(io.BytesIO(raw)); data = z.read(z.namelist()[0])
        elif raw[:2] == b"\x1f\x8b": data = gzip.decompress(raw)
        else: data = raw
        enc = "utf-16" if data[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8"
        t = data.decode(enc, "replace")
        print("FILE", kind, n, len(raw), len(data), raw[:4], re.sub(r"\s+", " ", t[:1800]))
        if kind != "stores":
            i = t.find("<Item", 4000) if kind == "pricefull" else t.find("<Promotion>", 4000)
            print("MID", re.sub(r"\s+", " ", t[i:i+1500]))
    except Exception as e:
        print("DL ERR", kind, type(e).__name__, e)
