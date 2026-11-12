"""One-off measurement: how much smaller would Shufersal data be if grouped?

Read-only. Downloads the latest PriceFull / PromoFull of every branch from the
official portal, counts, prints a report. Writes to no database and stores no file.

Usage: python3 measure_compression.py [--max-branches N] [--no-promos]
"""
import concurrent.futures as cf
import gzip, hashlib, io, json, os, re, sys, time
import xml.etree.ElementTree as ET
from collections import defaultdict
from html.parser import HTMLParser
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

PORTAL = "https://prices.shufersal.co.il/"
HOST = "pricesprodpublic.blob.core.windows.net"
CHAIN = "7290027600007"
NAME = re.compile(r"^(PriceFull|PromoFull)(\d{13})-(\d+)-(\d+)-(\d{8})-(\d{6})\.gz$")
CATEGORY = {"PriceFull": 2, "PromoFull": 4}


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = []

    def handle_starttag(self, tag, attrs):
        url = dict(attrs).get("href", "")
        parts = urlsplit(url)
        if tag != "a" or parts.scheme != "https" or parts.hostname != HOST:
            return
        name = parts.path.rsplit("/", 1)[-1]
        m = NAME.fullmatch(name)
        if not m or m[2] != CHAIN:
            return
        kind, _, sub, branch, day, hour = m.groups()
        self.files.append(dict(name=name, kind=kind, sub=sub, branch=str(int(branch)),
                               stamp=day + hour, url=url))


def fetch(url, limit, tries=3):
    last = None
    for attempt in range(tries):
        try:
            req = Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Measure/1.0"})
            with urlopen(req, timeout=60) as r:
                body = r.read(limit + 1)
            if len(body) > limit:
                raise ValueError("response too large")
            return body
        except Exception as error:  # noqa: BLE001 - report type only, never the signed URL
            last = error
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(type(last).__name__)


def listing(kind, **params):
    query = dict(catID=CATEGORY[kind], sort="Time", sortdir="DESC", **params)
    parser = Links()
    parser.feed(fetch(PORTAL + "FileObject/UpdateCategory?" + urlencode(query), 3_000_000).decode("utf-8", "replace"))
    return [f for f in parser.files if f["kind"] == kind]


def discover(kind):
    """Latest file per branch. Tries the all-stores listing page by page; if the
    portal ignores paging, falls back to asking branch by branch."""
    newest = {}

    def keep(files):
        added = 0
        for f in files:
            key = (f["sub"], f["branch"])
            if key not in newest:
                added += 1
            if key not in newest or newest[key]["stamp"] < f["stamp"]:
                newest[key] = f
        return added

    seen_names = set()
    for page in range(1, 120):
        try:
            files = listing(kind, storeId=0, page=page)
        except RuntimeError:
            break
        names = {f["name"] for f in files}
        if not names or names <= seen_names:
            break
        seen_names |= names
        keep(files)
    if len(newest) < 100:
        print(f"{kind}: paged listing gave {len(newest)} branches, asking branch by branch", flush=True)
        misses = 0
        for store in range(1, 900):
            try:
                found = keep(listing(kind, storeId=store))
            except RuntimeError:
                found = 0
            misses = 0 if found else misses + 1
            if misses > 150 and store > 500:
                break
    return list(newest.values())


def download_xml(f):
    raw = fetch(f["url"], 40_000_000)
    with gzip.GzipFile(fileobj=io.BytesIO(raw)) as src:
        return len(raw), src.read(150_000_000)


def text(node, key):
    value = node.findtext(key)
    return value.strip() if value and value.strip() else ""


def measure_prices(files):
    index = {}                                   # branch key -> bit position
    sub_of = {}
    products = defaultdict(dict)                 # (code,type) -> {(price,unit_price): bitmask}
    rows = gz_bytes = failed = 0
    with cf.ThreadPoolExecutor(6) as pool:
        for f, result in bounded(pool, files):
            if result is None:
                failed += 1
                continue
            size, xml = result
            gz_bytes += size
            key = (f["sub"], f["branch"])
            bit = 1 << index.setdefault(key, len(index))
            sub_of[index[key]] = f["sub"]
            try:
                root = ET.fromstring(xml)
            except ET.ParseError:
                failed += 1
                continue
            for item in root.iter("Item"):
                code, price = text(item, "ItemCode"), text(item, "ItemPrice")
                if not code or not price:
                    continue
                rows += 1
                slot = products[(code, text(item, "ItemType"))]
                pk = (price, text(item, "UnitOfMeasurePrice"))
                slot[pk] = slot.get(pk, 0) | bit
    sub_mask = defaultdict(int)
    for position, sub in sub_of.items():
        sub_mask[sub] |= 1 << position
    grouped = sum(len(p) for p in products.values())
    by_sub = sum(1 for p in products.values() for mask in p.values()
                 for sm in sub_mask.values() if mask & sm)
    branch_sets = {mask for p in products.values() for mask in p.values()}
    types = defaultdict(int)
    shape = defaultdict(int)
    for code, itype in products:
        types[itype or "missing"] += 1
        digits = code.isdigit()
        shape["ean13_729" if digits and len(code) == 13 and code.startswith("729")
              else "ean13_other" if digits and len(code) == 13
              else "ean8_or_12" if digits and len(code) in (8, 12)
              else "short_internal" if digits and len(code) < 8 else "other"] += 1
    spread = defaultdict(int)
    for p in products.values():
        n = len(p)
        spread["1" if n == 1 else "2-3" if n <= 3 else "4-10" if n <= 10 else "11+"] += 1
    return dict(branches=len(index), sub_chains=len(sub_mask), failed_files=failed,
                gz_megabytes=round(gz_bytes / 1e6, 1),
                rows_today_model=rows, unique_products=len(products),
                rows_grouped_by_price=grouped, rows_grouped_by_subchain_and_price=by_sub,
                distinct_branch_sets=len(branch_sets),
                shrink_factor=round(rows / grouped, 1) if grouped else None,
                shrink_factor_by_subchain=round(rows / by_sub, 1) if by_sub else None,
                products_by_item_type=dict(types), products_by_code_shape=dict(shape),
                products_by_number_of_distinct_prices=dict(spread))


def measure_promos(files):
    rows = failed = 0
    by_id = set()
    by_content = set()
    by_terms = set()                             # definition without update date and item list
    item_refs = 0
    item_pairs = set()                           # (promotion id, item code) stored once
    lists = defaultdict(set)                     # promotion id -> distinct item-list digests
    list_sizes = {}
    big = 0                                      # promotions listing more than 500 items
    json_bytes = unique_bytes = terms_bytes = 0
    with cf.ThreadPoolExecutor(6) as pool:
        for f, result in bounded(pool, files):
            if result is None:
                failed += 1
                continue
            try:
                root = ET.fromstring(result[1])
            except ET.ParseError:
                failed += 1
                continue
            for promo in root.iter("Promotion"):
                pid = text(promo, "PromotionID")
                if not pid:
                    continue
                rows += 1
                body = ET.tostring(promo)
                json_bytes += len(body)
                digest = hashlib.sha1(body).digest()
                by_id.add(pid)
                codes = [c.text.strip() for c in promo.iter("ItemCode") if c.text]
                item_refs += len(codes)
                ld = hashlib.sha1(",".join(sorted(codes)).encode()).digest()[:8]
                lists[pid].add(ld)
                list_sizes[ld] = len(codes)
                big += len(codes) > 500
                for code in codes:
                    item_pairs.add(hash((pid, code)))
                for tag in ("PromotionUpdateDate", "Groups", "PromotionItems"):
                    for parent in list(promo.iter()):
                        for child in list(parent):
                            if child.tag == tag:
                                parent.remove(child)
                terms = ET.tostring(promo)
                td = hashlib.sha1(terms).digest()
                if td not in by_terms:
                    by_terms.add(td)
                    terms_bytes += len(terms)
                if digest not in by_content:
                    by_content.add(digest)
                    unique_bytes += len(body)
    return dict(failed_files=failed, rows_today_model=rows, distinct_promotion_ids=len(by_id),
                distinct_identical_definitions=len(by_content),
                xml_megabytes_today_model=round(json_bytes / 1e6, 1),
                xml_megabytes_stored_once=round(unique_bytes / 1e6, 1),
                distinct_terms_without_items=len(by_terms),
                terms_megabytes_stored_once=round(terms_bytes / 1e6, 1),
                item_references_today_model=item_refs,
                distinct_promotion_item_pairs=len(item_pairs),
                promotions_with_over_500_items=big,
                promotion_ids_with_one_item_list=sum(1 for v in lists.values() if len(v) == 1),
                promotion_ids_with_several_item_lists=sum(1 for v in lists.values() if len(v) > 1),
                distinct_item_lists=len(list_sizes),
                item_rows_if_each_distinct_list_stored_once=sum(list_sizes.values()),
                shrink_factor=round(rows / len(by_content), 1) if by_content else None)


def bounded(pool, files, size=8):
    """Download a few files at a time so finished XML never piles up in memory."""
    for start in range(0, len(files), size):
        chunk = files[start:start + size]
        yield from zip(chunk, pool.map(lambda x: safe(download_xml, x), chunk))
        if start % 80 == 0:
            print(f"  processed {start + len(chunk)} of {len(files)}", flush=True)


def safe(fn, arg):
    try:
        return fn(arg)
    except Exception as error:  # noqa: BLE001
        print("skipped one file: " + type(error).__name__, file=sys.stderr, flush=True)
        return None


def main():
    limit = None
    if "--max-branches" in sys.argv:
        limit = int(sys.argv[sys.argv.index("--max-branches") + 1])
    report = {}
    files = sorted(discover("PriceFull"), key=lambda f: (f["sub"], int(f["branch"])))
    print(f"PriceFull: {len(files)} branches found", flush=True)
    if limit:
        files = files[:limit]
    report["prices"] = measure_prices(files)
    if "--no-promos" not in sys.argv:
        promos = sorted(discover("PromoFull"), key=lambda f: (f["sub"], int(f["branch"])))
        print(f"PromoFull: {len(promos)} branches found", flush=True)
        if limit:
            promos = promos[:limit]
        report["promotions"] = measure_promos(promos)
    out = json.dumps(report, ensure_ascii=False, indent=2)
    print(out)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as fh:
            fh.write("### Shufersal compression measurement\n\n```json\n" + out + "\n```\n")
    if not report["prices"]["branches"]:
        raise SystemExit("No branch files were found")


if __name__ == "__main__":
    main()
