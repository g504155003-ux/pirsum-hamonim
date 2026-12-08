"""Mishnat Yosef (KT import and marketing): the weekly neighbourhood sale, one price list for the whole country.

The public downloads page lists its files through a small JSON service; the files sit in public storage.
Read-only. The list is empty on the days between two sales (about Wednesday and Thursday).
"""
import datetime as dt
import gzip, io, json, re, zipfile
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

LIST_URL = "https://list-files.w5871031-kt.workers.dev/"
FILE_HOST = "kt-prices.s3.eu-central-003.backblazeb2.com"
CHAIN_ID = "5144744100002"
CHAIN_NAME = "משנת יוסף"
MARKINGS = True          # item names carry {markings}: kashrut, special price, production notes
NATIONWIDE = True        # a single on-line price list, offered in every city
NAME = re.compile(r"^(PriceFull|Stores)(\d{13})-(?:(\d+)-)?(\d+)-(\d{8})-(\d{6})\.xml\.gz$")
_rows = None


def _get(url, limit):
    request = Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"})
    with urlopen(request, timeout=60) as r:
        body = r.read(limit + 1)
    if len(body) > limit:
        raise ValueError("response too large")
    return body


def parse_row(row):
    name, url = str(row.get("name") or ""), str(row.get("url") or "")
    m = NAME.fullmatch(name)
    parts = urlsplit(url)
    if not m or m[2] != CHAIN_ID or parts.scheme != "https" or parts.hostname != FILE_HOST \
            or parts.path.rsplit("/", 1)[-1] != name:
        return None
    kind, _, sub, store, day, clock = m.groups()
    stamp = dt.datetime.strptime(day + clock, "%Y%m%d%H%M%S")
    return dict(name=name, kind=kind, sub=sub, branch=store, source_time=stamp.isoformat(), url=url)


def files():
    global _rows
    if _rows is None:
        listing = json.loads(_get(LIST_URL, 5_000_000))
        if isinstance(listing, dict):  # since Dec 2026 the service wraps the list: {"data": [...]}
            listing = listing.get("data") or listing.get("files") or []
        _rows = [f for f in (parse_row(r) for r in listing if isinstance(r, dict)) if f]
    return _rows


def discover(kind):
    """Newest complete price list per store. This chain publishes no promotions file."""
    newest = {}
    for f in files():
        if f["kind"] != kind:
            continue
        key = (int(f["sub"] or 0), int(f["branch"]))
        if key not in newest or newest[key]["source_time"] < f["source_time"]:
            newest[key] = f
    return [newest[k] for k in sorted(newest)]


def unpack(raw):
    """The files are named .gz but are zip archives; accept either."""
    if raw[:2] == b"PK":
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            data = z.read(z.namelist()[0])
    elif raw[:2] == b"\x1f\x8b":
        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as src:
            data = src.read(50_000_001)
    else:
        data = raw
    if len(data) > 50_000_000:
        raise ValueError("expanded XML too large")
    return data


def download(f):
    return unpack(_get(f["url"], 20_000_000))


def stores_xml():
    stores = sorted((f for f in files() if f["kind"] == "Stores"), key=lambda f: f["source_time"])
    if not stores:
        raise RuntimeError("stores file not listed")
    return unpack(_get(stores[-1]["url"], 5_000_000))


def past_price_lists():
    """Earlier complete price lists still published (about three months), newest first, one per day."""
    seen, out = set(), []
    for f in sorted((f for f in files() if f["kind"] == "PriceFull"), key=lambda f: f["source_time"], reverse=True)[1:]:
        if f["source_time"][:10] not in seen:
            seen.add(f["source_time"][:10])
            out.append(f)
    return out
