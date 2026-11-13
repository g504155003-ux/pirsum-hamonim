"""Read-only probe of the public price-transparency file server (user name only, no password)."""
import gzip, io, json, re, sys, zipfile
from http.cookiejar import CookieJar
from urllib.parse import urlencode
from urllib.request import HTTPCookieProcessor, Request, build_opener

BASE = "https://url.retail.publishedprices.co.il"
USER = sys.argv[1] if len(sys.argv) > 1 else "osherad"
opener = build_opener(HTTPCookieProcessor(CookieJar()))
UA = {"User-Agent": "Pirsum-Hamonim Price Importer/2.0"}

def call(path, data=None, headers=None, limit=60_000_000):
    req = Request(BASE + path, data=urlencode(data).encode() if data is not None else None, headers=dict(UA, **(headers or {})))
    try:
        with opener.open(req, timeout=60) as r:
            return r.status, r.read(limit), r.geturl()
    except Exception as error:  # noqa: BLE001
        return getattr(error, "code", 0) or type(error).__name__, b"", ""

status, page, url = call("/login")
print("login page", status, len(page), url)
token = re.search(rb'name="csrftoken"\s+content="([^"]+)"', page) or re.search(rb'csrftoken"\s+value="([^"]+)"', page)
print("csrf found", bool(token))
status, body, url = call("/login/user", dict(username=USER, password="", csrftoken=token.group(1).decode() if token else "", r=""))
print("login", status, url, len(body))
status, page, url = call("/file")
token2 = re.search(rb'name="csrftoken"\s+content="([^"]+)"', page)
print("file page", status, url, len(page), "csrf", bool(token2))
status, body, _ = call("/file/json/dir", dict(sEcho=1, iColumns=5, sColumns=",,,,", iDisplayStart=0, iDisplayLength=100000,
    mDataProp_0="fname", mDataProp_1="typeLabel", mDataProp_2="size", mDataProp_3="ftime", mDataProp_4="", sSearch="",
    bRegex="false", iSortingCols=0, cd="/", csrftoken=token2.group(1).decode() if token2 else ""), {"X-Requested-With": "XMLHttpRequest"})
print("dir", status, len(body), body[:200])
try:
    rows = json.loads(body).get("aaData", [])
except Exception:
    rows = []
names = [r.get("fname") or r.get("name") for r in rows]
print("files", len(names))
kinds = {}
for n in names:
    m = re.match(r"([A-Za-z]+)", n or "")
    kinds.setdefault(m.group(1) if m else "?", []).append(n)
for k, v in kinds.items():
    print(" ", k, len(v), sorted(v)[-2:])
print("row sample", rows[:1])

def show(prefix, chars):
    cand = sorted(n for n in names if n.startswith(prefix))
    if not cand:
        print("none for", prefix); return
    status, raw, _ = call("/file/d/" + cand[-1])
    print("=====", cand[-1], status, len(raw), raw[:4])
    try:
        if raw[:2] == b"PK":
            z = zipfile.ZipFile(io.BytesIO(raw)); data = z.read(z.namelist()[0])
        elif raw[:2] == b"\x1f\x8b":
            data = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
        else:
            data = raw
        for enc in ("utf-8", "utf-16", "cp1255"):
            try:
                txt = data.decode(enc); break
            except Exception:
                continue
        print("bytes", len(data), "encoding", enc); print(txt[:chars]); print("...TAIL...", txt[-300:])
    except Exception as error:  # noqa: BLE001
        print("decode failed", type(error).__name__)
show("Stores", 1800); show("PriceFull", 1800); show("PromoFull", 3000)
