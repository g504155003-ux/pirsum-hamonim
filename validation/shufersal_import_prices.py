"""Import Shufersal PriceFull snapshots into PostgreSQL.

Install psycopg[binary] and set SHUFERSAL_DATABASE_URL. Run:
    python3 tools/shufersal/import_prices.py /path/to/PriceFull<chain>-<subchain>-<store>-<date>-<time>.gz
Or fetch the newest listed snapshot for one or more subchain/store pairs:
    python3 tools/shufersal/import_prices.py --store 002:098 --store 001:093
Use --all-stores --batch-size 25 to discover stores and sync a bounded batch.
Subsequent batches prioritize stores that have not been attempted recently.
Add --validate-only to download and parse without connecting to PostgreSQL.
The database user needs schema creation rights for initial setup.
"""
import argparse
from datetime import datetime
from decimal import Decimal
import gzip
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

FILE_NAME = re.compile(r"PriceFull(\d+)-(\d+)-(\d+)-(\d{8})-(\d{6})\.gz", re.I)
SHUFERSAL_CHAIN = "7290027600007"
STORES_NAME = re.compile(r"Stores7290027600007-000-(\d{8})-(\d{3,6})\.gz", re.I)
PORTAL = "https://prices.shufersal.co.il/"
DOWNLOAD_HOST = "pricesprodpublic.blob.core.windows.net"
MAX_DOWNLOAD_BYTES = 32 * 1024 * 1024

SCHEMA = """
CREATE SCHEMA IF NOT EXISTS shufersal_import;
CREATE TABLE IF NOT EXISTS shufersal_import.store_snapshot (
    store_id text PRIMARY KEY,
    source_time timestamp NOT NULL,
    source_file text NOT NULL,
    item_count integer NOT NULL,
    imported_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS shufersal_import.price (
    store_id text NOT NULL,
    barcode text NOT NULL,
    name text,
    manufacturer text,
    quantity text,
    unit_of_measure text,
    price numeric NOT NULL,
    unit_price numeric,
    PRIMARY KEY (store_id, barcode)
);
CREATE INDEX IF NOT EXISTS shufersal_price_barcode
    ON shufersal_import.price (barcode, store_id);
CREATE TABLE IF NOT EXISTS shufersal_import.store_sync_attempt (
    subchain_id text NOT NULL,
    store_id text NOT NULL,
    attempted_at timestamptz NOT NULL,
    status text NOT NULL,
    PRIMARY KEY (subchain_id, store_id)
);
"""

def normalize_store(value):
    return str(int(value))


def parse_filename(filename):
    match = FILE_NAME.fullmatch(filename)
    if not match or match[1] != SHUFERSAL_CHAIN:
        raise ValueError("Expected a Shufersal PriceFull filename")
    subchain = normalize_store(match[2])
    store = normalize_store(match[3])
    source_time = datetime.strptime(match[4] + match[5], "%Y%m%d%H%M%S")

    return subchain, store, source_time


class PortalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        href = dict(attrs).get("href")
        if not href:
            return
        url = urljoin(PORTAL, href)
        parts = urlsplit(url)
        if parts.scheme == "https" and parts.netloc == DOWNLOAD_HOST:
            self.links.append((parts.path.rsplit("/", 1)[-1], url))


def portal_links(html):
    parser = PortalLinks()
    parser.feed(html)
    return parser.links


def latest_price_full(html, subchain, store):
    candidates = []
    for filename, url in portal_links(html):
        try:
            file_subchain, file_store, source_time = parse_filename(filename)
        except ValueError:
            continue
        if (file_subchain, file_store) == (subchain, store):
            candidates.append((source_time, filename, url))
    if not candidates:
        raise ValueError(f"No PriceFull listed for subchain {subchain}, store {store}")
    return max(candidates, key=lambda candidate: candidate[0])


def fetch(url, timeout, maximum):
    request = Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Importer/1.0"})
    with urlopen(request, timeout=timeout) as response:
        data = response.read(maximum + 1)
    if len(data) > maximum:
        raise ValueError("Response exceeded the permitted download size")
    return data


def fetch_with_retry(url, timeout, maximum, phase):
    for attempt in range(2):
        try:
            return fetch(url, timeout, maximum)
        except HTTPError as error:
            if error.code in (401, 403) and phase == "download":
                raise
            if attempt == 0 and error.code in (500, 502, 503, 504):
                sleep(1)
                continue
            raise OSError(f"{phase}: HTTP {error.code}") from error
        except (TimeoutError, URLError) as error:
            if attempt == 0:
                sleep(1)
                continue
            raise OSError(f"{phase}: {error}") from error


def fetch_listing(category, store):
    query = urlencode({"catID": category, "storeId": store, "sort": "Time", "sortdir": "DESC"})
    url = urljoin(PORTAL, f"FileObject/UpdateCategory?{query}")
    return fetch_with_retry(url, timeout=45, maximum=2 * 1024 * 1024,
                            phase="listing").decode("utf-8")


def parse_stores(xml):
    root = ElementTree.fromstring(xml)
    if root.findtext("ChainID", "").strip() != SHUFERSAL_CHAIN:
        raise ValueError("Stores XML chain does not match Shufersal")
    stores = []
    for group in root.findall("./SubChains/SubChain"):
        subchain = normalize_store(group.findtext("SubChainID", "").strip())
        for entry in group.findall("./Stores/Store"):
            store = normalize_store(entry.findtext("StoreID", "").strip())
            stores.append((subchain, store))
    if not stores:
        raise ValueError("Stores XML contains no stores")
    return list(dict.fromkeys(stores))


def discover_stores():
    for attempt in range(2):
        candidates = []
        for filename, url in portal_links(fetch_listing(5, 0)):
            match = STORES_NAME.fullmatch(filename)
            if match:
                candidates.append((match[1], match[2], filename, url))
        if not candidates:
            raise ValueError("No Shufersal Stores file listed")
        _, _, filename, url = max(candidates)
        try:
            data = fetch_with_retry(url, timeout=45, maximum=MAX_DOWNLOAD_BYTES,
                                    phase="download")
        except HTTPError as error:
            if attempt == 0:
                continue
            raise OSError(f"Stores download: HTTP {error.code} after refreshing the listing") from error
        return filename, parse_stores(gzip.decompress(data))


def sync_store(connection, subchain, store):
    for attempt in range(2):
        source_time, filename, url = latest_price_full(fetch_listing(2, store), subchain, store)
        previous = None
        if connection is not None:
            previous = connection.execute("""
                SELECT source_time FROM shufersal_import.store_snapshot WHERE store_id = %s
            """, (store,)).fetchone()
        if previous and previous[0] >= source_time:
            return {"store": store, "status": "skipped", "file": filename}
        try:
            data = fetch_with_retry(url, timeout=45, maximum=MAX_DOWNLOAD_BYTES,
                                    phase="download")
        except HTTPError as error:
            if attempt == 0:
                continue
            raise OSError(f"download: HTTP {error.code} after refreshing the listing") from error

        with TemporaryDirectory() as folder:
            path = Path(folder) / filename
            path.write_bytes(data)
            if connection is None:
                _, _, rows = parse_snapshot(path)
                return {"store": store, "subchain": subchain, "status": "validated",
                        "file": filename, "items": len(rows)}
            return import_snapshot(connection, path)


def parse_snapshot(path):
    subchain, store, source_time = parse_filename(path.name)
    with gzip.open(path, "rb") as source:
        root = ElementTree.parse(source).getroot()
    header = {child.tag.casefold(): (child.text or "").strip() for child in root}
    if header.get("chainid") != SHUFERSAL_CHAIN:
        raise ValueError("XML chain does not match Shufersal")
    if normalize_store(header.get("subchainid", "")) != subchain:
        raise ValueError("XML subchain does not match the filename")
    if normalize_store(header.get("storeid", "")) != store:
        raise ValueError("XML store does not match the filename")

    rows = {}
    for item in root.findall("./Items/Item"):
        def field(tag):
            return item.findtext(tag, "").strip() or None

        barcode = field("ItemCode")
        if not barcode:
            raise ValueError("PriceFull item is missing ItemCode")
        price = Decimal(field("ItemPrice") or "")
        raw_unit_price = field("UnitOfMeasurePrice")
        unit_price = Decimal(raw_unit_price) if raw_unit_price is not None else None
        for amount in (price, unit_price):
            if amount is not None and (not amount.is_finite() or amount < 0):
                raise ValueError(f"Invalid price for {barcode}")
        manufacturer = field("ManufactureName") or field("ManufacturerName")
        row = (barcode, field("ItemName"), manufacturer,
               field("Quantity"), field("UnitOfMeasure"), price, unit_price)
        if barcode in rows and rows[barcode] != row:
            raise ValueError(f"Conflicting rows for {barcode}")
        rows[barcode] = row

    if not rows:
        raise ValueError("Empty PriceFull snapshot")
    return store, source_time, rows.values()


def import_snapshot(connection, path):
    store, source_time, rows = parse_snapshot(path)
    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute("SELECT pg_advisory_xact_lock(44991, %s)", (int(store),))
        cursor.execute("""
            SELECT source_time FROM shufersal_import.store_snapshot WHERE store_id = %s
        """, (store,))
        previous = cursor.fetchone()
        if previous and previous[0] >= source_time:
            return {"store": store, "status": "skipped", "file": path.name}

        cursor.execute("""
            CREATE TEMP TABLE shufersal_price_stage
                (LIKE shufersal_import.price INCLUDING DEFAULTS) ON COMMIT DROP
        """)
        with cursor.copy("COPY shufersal_price_stage FROM STDIN") as copy:
            for row in rows:
                copy.write_row((store, *row))
        cursor.execute("""
            INSERT INTO shufersal_import.price AS existing
            SELECT * FROM shufersal_price_stage
            ON CONFLICT (store_id, barcode) DO UPDATE SET
                (name, manufacturer, quantity, unit_of_measure, price, unit_price) =
                (excluded.name, excluded.manufacturer, excluded.quantity,
                 excluded.unit_of_measure, excluded.price, excluded.unit_price)
            WHERE (existing.name, existing.manufacturer, existing.quantity,
                   existing.unit_of_measure, existing.price, existing.unit_price)
                IS DISTINCT FROM (excluded.name, excluded.manufacturer, excluded.quantity,
                   excluded.unit_of_measure, excluded.price, excluded.unit_price)
        """)
        changed = cursor.rowcount
        cursor.execute("""
            DELETE FROM shufersal_import.price AS existing
            WHERE existing.store_id = %s AND NOT EXISTS (
                SELECT 1 FROM shufersal_price_stage AS stage
                WHERE stage.barcode = existing.barcode
            )
        """, (store,))
        removed = cursor.rowcount
        cursor.execute("""
            INSERT INTO shufersal_import.store_snapshot
                (store_id, source_time, source_file, item_count)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (store_id) DO UPDATE SET
                (source_time, source_file, item_count, imported_at) =
                (excluded.source_time, excluded.source_file, excluded.item_count, now())
        """, (store, source_time, path.name, len(rows)))

    return {"store": store, "status": "imported", "items": len(rows),
            "changed": changed, "removed": removed}


def store_pair(value):
    if not re.fullmatch(r"[0-9]+:[0-9]+", value):
        raise argparse.ArgumentTypeError("Expected SUBCHAIN:STORE")
    subchain, store = value.split(":")
    return normalize_store(subchain), normalize_store(store)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="*", type=Path)
    parser.add_argument("--store", type=store_pair, action="append", default=[])
    parser.add_argument("--all-stores", action="store_true")
    parser.add_argument("--batch-size", type=int)
    parser.add_argument("--validate-only", action="store_true")
    args = parser.parse_args()
    if sum((bool(args.files), bool(args.store), args.all_stores)) != 1:
        parser.error("Pass local files, one or more --store options, or --all-stores")
    if args.batch_size is not None and (
        args.batch_size < 1 or not args.all_stores or args.validate_only
    ):
        parser.error("--batch-size requires a positive count and --all-stores in import mode")
    if args.all_stores:
        try:
            filename, args.store = discover_stores()
        except (OSError, ValueError, EOFError, ElementTree.ParseError) as error:
            parser.exit(1, f"Store discovery failed: {error}\n")
        print(json.dumps({"stores_file": filename, "stores_found": len(args.store)}))
    if args.validate_only and args.store:
        run_stores(None, args.store)
        return
    if args.validate_only:
        for path in args.files:
            store, source_time, rows = parse_snapshot(path)
            print(json.dumps({"store": store, "source_time": source_time.isoformat(),
                              "items": len(rows)}))
        return

    import psycopg

    with psycopg.connect(os.environ["SHUFERSAL_DATABASE_URL"], autocommit=True) as connection:
        connection.execute(SCHEMA)
        for path in args.files:
            print(json.dumps(import_snapshot(connection, path)))

        if args.all_stores:
            run_network_batch(connection, args.store, args.batch_size, (psycopg.Error,))
        else:
            run_stores(connection, args.store, (psycopg.Error,))


def run_network_batch(connection, stores, batch_size, database_errors):
    acquired = connection.execute("SELECT pg_try_advisory_lock(44992, 0)").fetchone()[0]
    if not acquired:
        print(json.dumps({"status": "skipped", "reason": "another network batch is running"}))
        return
    try:
        recent = connection.execute("""
            SELECT subchain_id, store_id FROM shufersal_import.store_sync_attempt
            ORDER BY attempted_at, subchain_id, store_id
        """).fetchall()
        order = {pair: index for index, pair in enumerate(recent)}
        selected = sorted(stores, key=lambda pair: order.get(pair, -1))[:batch_size]
        print(json.dumps({"stores_in_batch": len(selected), "stores_discovered": len(stores)}))
        run_stores(connection, selected, database_errors, record_attempts=True)
    finally:
        connection.execute("SELECT pg_advisory_unlock(44992, 0)")


def run_stores(connection, stores, database_errors=(), record_attempts=False):
    errors = (OSError, ValueError, EOFError, ArithmeticError, ElementTree.ParseError) + database_errors
    failed = False
    for subchain, store in dict.fromkeys(stores):
        try:
            result = sync_store(connection, subchain, store)
        except errors as error:
            failed = True
            result = {"store": store, "subchain": subchain,
                      "status": "failed", "error": str(error)}
        print(json.dumps(result))
        if record_attempts:
            connection.execute("""
                INSERT INTO shufersal_import.store_sync_attempt
                    (subchain_id, store_id, attempted_at, status)
                VALUES (%s, %s, clock_timestamp(), %s)
                ON CONFLICT (subchain_id, store_id) DO UPDATE SET
                    (attempted_at, status) = (excluded.attempted_at, excluded.status)
            """, (subchain, store, result["status"]))
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()