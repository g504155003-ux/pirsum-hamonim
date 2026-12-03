"""Netiv HaChesed (Super Chesed, incl. Bar-Kol): the chain's own public downloads page.

The page lists one day's files (?Date=YYYY-MM-DD); today's page is empty until the morning upload (about 05:15
Israel time), so the last few days are read and the newest full file per store is taken. Read-only.
The site answers only to addresses in Israel. When IL_RELAY_URL and IL_RELAY_TOKEN are set, every request goes
through our small relay in Tel Aviv (tools/relay/netiv_relay_cloudrun.py); otherwise the site is asked directly.
"""
import datetime as dt
import gzip, io, os, re, zipfile
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

BASE = "https://app.netiv-hesed.com/"
CHAIN_ID = "7290058160839"
CHAIN_NAME = "נתיב החסד"
LOOKBACK_DAYS = 2
NEEDS_RELAY = True
NAME = re.compile(r"^(PriceFull|PromoFull|Stores)(\d{13})-(\d+)-(?:(\d+)-)?(\d{8})-(\d{6})\.(?:gz|xml)$", re.I)
LINK = re.compile(r'href="/Prices/Download\?fileName=([A-Za-z0-9.\-]+)"')
KINDS = {"pricefull": "PriceFull", "promofull": "PromoFull", "stores": "Stores"}
_files = None


def _get(path, limit):
    relay, token = os.environ.get("IL_RELAY_URL", ""), os.environ.get("IL_RELAY_TOKEN", "")
    if relay and token:
        if not relay.startswith("https://"):
            raise ValueError("relay address must be https")
        request = Request(relay.rstrip("/") + "/?" + urlencode({"path": path}), headers={"x-relay-token": token})
    else:
        request = Request(BASE.rstrip("/") + path, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"})
    with urlopen(request, timeout=60) as r:
        body = r.read(limit + 1)
    if len(body) > limit:
        raise ValueError("response too large")
    return body


def parse_name(name):
    m = NAME.fullmatch(name)
    if not m or m[2] != CHAIN_ID:
        return None
    kind, _, sub, store, day, clock = m.groups()
    kind = KINDS[kind.lower()]
    if (kind == "Stores") != (store is None):
        return None
    stamp = dt.datetime.strptime(day + clock, "%Y%m%d%H%M%S")
    return dict(name=name, kind=kind, sub=sub, branch=store, source_time=stamp.isoformat())


def parse_listing(html):
    return [f for f in (parse_name(n) for n in LINK.findall(html)) if f]


def files(today=None):
    global _files
    if _files is None:
        today = today or dt.datetime.now(ZoneInfo("Asia/Jerusalem")).date()
        found = {}
        for back in range(LOOKBACK_DAYS):
            day = today - dt.timedelta(days=back)
            html = _get("/?Date=" + day.isoformat(), 5_000_000).decode("utf-8", "replace")
            for f in parse_listing(html):
                found[f["name"]] = f
        _files = list(found.values())
    return _files


def discover(kind):
    """Newest complete file per store among the last few days."""
    newest = {}
    for f in files():
        if f["kind"] != kind:
            continue
        key = int(f["branch"])
        if key not in newest or newest[key]["source_time"] < f["source_time"]:
            newest[key] = f
    return [newest[k] for k in sorted(newest)]


def unpack(raw):
    if raw[:2] == b"\x1f\x8b":
        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as src:
            data = src.read(150_000_001)
    elif raw[:2] == b"PK":
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            data = z.read(z.namelist()[0])
    else:
        data = raw
    if len(data) > 150_000_000:
        raise ValueError("expanded XML too large")
    return data


def _download(name, limit):
    return unpack(_get("/Prices/Download?fileName=" + quote(name), limit))


def download(f):
    return _download(f["name"], 40_000_000)


def stores_xml():
    stores = sorted((f for f in files() if f["kind"] == "Stores"), key=lambda f: f["source_time"])
    if not stores:
        raise RuntimeError("stores file not listed")
    return _download(stores[-1]["name"], 5_000_000)
