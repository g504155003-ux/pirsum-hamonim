"""Official Shufersal portal: discover and download the latest complete files of every store.

Read-only against the public source. Signed blob URLs stay in memory and are never logged.
"""
import datetime as dt
import gzip, io, re, time
from html.parser import HTMLParser
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

PORTAL = "https://prices.shufersal.co.il/"
HOST = "pricesprodpublic.blob.core.windows.net"
CHAIN_ID = "7290027600007"
CHAIN_NAME = "שופרסל"
NAME = re.compile(r"^(PriceFull|PromoFull)(\d{13})-(\d+)-(\d+)-(\d{8})-(\d{6})\.gz$")
CATEGORY = {"PriceFull": 2, "PromoFull": 4, "Stores": 5}


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files, self.other = [], []

    def handle_starttag(self, tag, attrs):
        url = dict(attrs).get("href", "")
        parts = urlsplit(url)
        if tag != "a" or parts.scheme != "https" or parts.hostname != HOST:
            return
        name = parts.path.rsplit("/", 1)[-1]
        m = NAME.fullmatch(name)
        if not m:
            self.other.append((name, url))
            return
        if m[2] != CHAIN_ID:
            return
        kind, _, sub, branch, day, hour = m.groups()
        stamp = dt.datetime.strptime(day + hour, "%Y%m%d%H%M%S")
        self.files.append(dict(name=name, kind=kind, sub=sub, branch=branch,
                               source_time=stamp.isoformat(), url=url))


def fetch(url, limit, tries=3):
    last = None
    for attempt in range(tries):
        try:
            req = Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"})
            with urlopen(req, timeout=60) as r:
                body = r.read(limit + 1)
            if len(body) > limit:
                raise ValueError("response too large")
            return body
        except Exception as error:  # noqa: BLE001 - only the error type is reported
            last = error
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(type(last).__name__)


def _page(category, **params):
    parser = Links()
    query = dict(catID=category, sort="Time", sortdir="DESC", **params)
    parser.feed(fetch(PORTAL + "FileObject/UpdateCategory?" + urlencode(query), 3_000_000).decode("utf-8", "replace"))
    return parser


def discover(kind):
    """Newest complete file per store, walking the all-stores listing page by page."""
    newest, seen = {}, set()
    for page in range(1, 200):
        files = [f for f in _page(CATEGORY[kind], storeId=0, page=page).files if f["kind"] == kind]
        names = {f["name"] for f in files}
        if not names or names <= seen:
            break
        seen |= names
        for f in files:
            key = (int(f["sub"]), int(f["branch"]))
            if key not in newest or newest[key]["source_time"] < f["source_time"]:
                newest[key] = f
    return [newest[k] for k in sorted(newest)]


def download(f):
    raw = fetch(f["url"], 40_000_000)
    with gzip.GzipFile(fileobj=io.BytesIO(raw)) as src:
        xml = src.read(150_000_001)
    if len(xml) > 150_000_000:
        raise ValueError("expanded XML too large")
    return xml


def stores_xml():
    links = [url for name, url in _page(CATEGORY["Stores"], storeId=0).other
             if name.startswith("Stores" + CHAIN_ID)]
    if not links:
        raise RuntimeError("stores file not listed")
    with gzip.GzipFile(fileobj=io.BytesIO(fetch(links[0], 20_000_000))) as src:
        return src.read(50_000_000)
