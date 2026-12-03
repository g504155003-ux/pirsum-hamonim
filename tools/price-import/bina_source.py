"""Chains whose price files are served by binaprojects.com (Maayan 2000, King Store, Super Sapir, ...). Read-only.

Listing: MainIO_Hok.aspx returns JSON rows for one file type (4 PriceFull, 5 PromoFull, 1 Stores) of the last days;
Download.aspx?FileNm=X answers with the file's real address ({"SPath": ...}), which is then fetched.
"""
import datetime as dt
import gzip, io, json, re, zipfile
from http.cookiejar import CookieJar
from urllib.parse import quote, urlencode
from urllib.request import HTTPCookieProcessor, Request, build_opener

NAME = re.compile(r"^(PriceFull|PromoFull|Stores)(\d{13})-(\d+)-(?:(\d+)-)?(\d{8})-?(\d{4,6})\.(?:gz|xml|zip)$", re.I)
TYPE_IDS = {"Stores": 1, "PriceFull": 4, "PromoFull": 5}
KINDS = {"pricefull": "PriceFull", "promofull": "PromoFull", "stores": "Stores"}
HEADERS = {"User-Agent": "Pirsum-Hamonim Price Importer/2.0"}


class BinaSource:
    def __init__(self, prefix, chain_id, chain_name):
        self.BASE = f"https://{prefix}.binaprojects.com/"
        self.CHAIN_ID, self.CHAIN_NAME = chain_id, chain_name
        self._opener = build_opener(HTTPCookieProcessor(CookieJar()))
        self._lists = {}

    def _get(self, url, limit):
        with self._opener.open(Request(url, headers=HEADERS), timeout=60) as r:
            body = r.read(limit + 1)
        if len(body) > limit:
            raise ValueError("response too large")
        return body

    def parse_name(self, name):
        m = NAME.fullmatch(name.strip())
        if not m or m[2] != self.CHAIN_ID:
            return None
        kind, _, sub, store, day, clock = m.groups()
        kind = KINDS[kind.lower()]
        if (kind == "Stores") != (store is None):
            return None
        stamp = dt.datetime.strptime(day + clock.ljust(6, "0"), "%Y%m%d%H%M%S")
        return dict(name=name.strip(), kind=kind, sub=sub, branch=store, source_time=stamp.isoformat())

    def _listing(self, kind):
        if kind not in self._lists:
            query = urlencode({"_": self.CHAIN_ID, "wReshet": "הכל", "WFileType": TYPE_IDS[kind], "WDate": "", "WStore": ""})
            rows = json.loads(self._get(self.BASE + "MainIO_Hok.aspx?" + query, 10_000_000))
            self._lists[kind] = [f for f in (self.parse_name(r.get("FileNm", "")) for r in rows) if f and f["kind"] == kind]
        return self._lists[kind]

    def discover(self, kind):
        """Newest full file per store."""
        newest = {}
        for f in self._listing(kind):
            key = (int(f["sub"]), int(f["branch"]))
            if key not in newest or newest[key]["source_time"] < f["source_time"]:
                newest[key] = f
        return [newest[k] for k in sorted(newest)]

    def _download(self, name, limit):
        target = json.loads(self._get(self.BASE + "Download.aspx?FileNm=" + quote(name), 100_000))[0]["SPath"]
        if not re.match(r"^https://[A-Za-z0-9-]+\.binaprojects\.com/", target, re.I):
            raise ValueError("unexpected download address")
        raw = self._get(target, limit)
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

    def download(self, f):
        return self._download(f["name"], 40_000_000)

    def stores_xml(self):
        stores = sorted(self._listing("Stores"), key=lambda f: f["source_time"])
        if not stores:
            raise RuntimeError("stores file not listed")
        return self._download(stores[-1]["name"], 5_000_000)
