"""Chains that publish on the shared public server (NCR "Published Prices", secure FTP,
user name only). Read-only: list the account's files and download the newest complete ones."""
import datetime as dt
import gzip, io, re, threading, time, zipfile
from ftplib import FTP_TLS

HOST = "url.retail.publishedprices.co.il"
NAME = re.compile(r"^(PriceFull|PromoFull)(\d{13})-(?:(\d+)-)?(\d+)-(\d{8})-?(\d{4,6})\.(?:gz|xml)$", re.I)
KINDS = {"pricefull": "PriceFull", "promofull": "PromoFull"}
MAX_AGE_DAYS = 3                 # an older "newest" file means the store stopped publishing


def parse_name(name, chain_id):
    m = NAME.fullmatch(name)
    if not m or m[2] != chain_id:
        return None
    kind, _, sub, store, day, clock = m.groups()
    stamp = dt.datetime.strptime(day + clock.ljust(6, "0"), "%Y%m%d%H%M%S")
    return dict(name=name, kind=KINDS[kind.lower()], sub=sub, branch=store, source_time=stamp.isoformat())


class CerberusSource:
    def __init__(self, user, chain_id, chain_name):
        self.user, self.CHAIN_ID, self.CHAIN_NAME = user, chain_id, chain_name
        self._local = threading.local()
        self._names = None

    def _connect(self):
        ftp = FTP_TLS(HOST, self.user, "", timeout=60)
        ftp.prot_p()
        ftp.trust_server_pasv_ipv4_address = True      # the server answers with its data-channel address
        return ftp

    def _ftp(self, fresh=False):
        if fresh or getattr(self._local, "ftp", None) is None:
            self._local.ftp = self._connect()
        return self._local.ftp

    def _retry(self, action):
        last = None
        for attempt in range(3):
            try:
                return action(self._ftp(fresh=attempt > 0))
            except Exception as error:  # noqa: BLE001 - only the error type is reported
                last = error
                time.sleep(2 * (attempt + 1))
        raise RuntimeError(type(last).__name__)

    def names(self):
        if self._names is None:
            self._names = self._retry(lambda ftp: ftp.nlst())
        return self._names

    def discover(self, kind, today=None):
        """Newest complete file per store; stores whose newest file is stale are left out."""
        newest = {}
        for name in self.names():
            f = parse_name(name, self.CHAIN_ID)
            if not f or f["kind"] != kind:
                continue
            key = (int(f["sub"] or 0), int(f["branch"]))
            if key not in newest or newest[key]["source_time"] < f["source_time"]:
                newest[key] = f
        limit = ((today or dt.datetime.now()) - dt.timedelta(days=MAX_AGE_DAYS)).isoformat()
        return [newest[k] for k in sorted(newest) if newest[k]["source_time"] >= limit]

    def _read(self, name, limit):
        def fetch(ftp):
            buf = io.BytesIO()
            def keep(block):
                buf.write(block)
                if buf.tell() > limit:
                    raise ValueError("file too large")
            ftp.retrbinary("RETR " + name, keep)
            return buf.getvalue()
        raw = self._retry(fetch)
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
        return self._read(f["name"], 40_000_000)

    def stores_xml(self):
        stores = sorted(n for n in self.names() if re.match(r"(?i)stores" + self.CHAIN_ID, n))
        if not stores:
            raise RuntimeError("stores file not listed")
        return self._read(stores[-1], 20_000_000)
