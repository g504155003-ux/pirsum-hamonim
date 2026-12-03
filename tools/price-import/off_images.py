"""Weekly: pictures of our products from Open Food Facts (free to show with credit).

Reads Open Food Facts' public daily export once (streamed, never stored whole), keeps the front picture of every
barcode we hold, and saves the links through the import gateway. Pictures that disappeared from Open Food Facts
are removed at the end, but only after a pass that found a sensible number of pictures.
"""
import csv, gzip, io, os, re, sys, time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from sync_chain import Gateway  # noqa: E402

EXPORT = "https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz"
UA = {"User-Agent": "PirsumHamonim-PriceCompare/1.0 (weekly picture links; github.com/g504155003-ux/pirsum-hamonim)"}
PICTURE = re.compile(r"^https://images\.openfoodfacts\.org/images/products/[0-9/]+/[A-Za-z0-9_.-]+\.(jpg|png)$")
BATCH = 5000


def main():
    if os.environ.get("IMAGES_FORCE") != "true" and datetime.now(timezone.utc).weekday() != 6:
        print("Pictures are refreshed on Sundays; nothing to do today.")
        return
    gateway = Gateway()
    codes = set(gateway.call({"action": "image_codes"})["codes"])
    print("barcodes we hold:", len(codes))
    stamp = datetime.now(timezone.utc).isoformat()
    csv.field_size_limit(1 << 30)
    started, rows, found, scanned = time.time(), [], 0, 0
    with urlopen(Request(EXPORT, headers=UA), timeout=120) as response:
        text = io.TextIOWrapper(gzip.GzipFile(fileobj=response), encoding="utf-8", errors="replace", newline="")
        reader = csv.reader(text, delimiter="\t", quoting=csv.QUOTE_NONE)
        header = next(reader)
        at_code, at_small, at_full = header.index("code"), header.index("image_small_url"), header.index("image_url")
        for record in reader:
            scanned += 1
            if len(record) <= max(at_code, at_small, at_full):
                continue
            code = record[at_code].strip().lstrip("0")
            if code not in codes:
                continue
            url = record[at_small].strip() or record[at_full].strip()
            url = re.sub(r"\.(100|200)\.(jpg|png)$", r".400.\2", url)     # sharper than the 200 px thumbnail
            if not PICTURE.match(url):
                continue
            rows.append([code, url]); found += 1
            if len(rows) >= BATCH:
                print(gateway.call({"action": "images_load", "rows": rows, "stamp": stamp})); rows = []
    if rows:
        print(gateway.call({"action": "images_load", "rows": rows, "stamp": stamp}))
    print(f"scanned {scanned} Open Food Facts products in {time.time() - started:.0f}s; pictures for {found} of ours")
    if found >= 500:
        print(gateway.call({"action": "images_finish", "stamp": stamp}))
    else:
        print("Too few pictures found; keeping the earlier ones.")


if __name__ == "__main__":
    main()
