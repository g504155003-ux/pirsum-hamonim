"""Read-only probe of the public price-transparency FTP server (user name only, no password)."""
import gzip, io, re, sys, zipfile
from collections import Counter
from ftplib import FTP_TLS

HOST = "url.retail.publishedprices.co.il"
USER = sys.argv[1] if len(sys.argv) > 1 else "osherad"
ftp = FTP_TLS(HOST, USER, "", timeout=60)
ftp.prot_p()
print("welcome", ftp.getwelcome()[:80])
try:
    entries = [(n, f) for n, f in ftp.mlsd("/")]
    names = [n for n, f in entries if f.get("type") == "file"]
    print("mlsd ok; sample facts", entries[:1])
except Exception as error:  # noqa: BLE001
    print("mlsd failed", type(error).__name__); names = ftp.nlst("/")
print("files", len(names))
kinds = Counter(re.match(r"/?([A-Za-z]+)", n).group(1) for n in names if re.match(r"/?[A-Za-z]+", n))
print(dict(kinds))
for kind in ("Stores", "PriceFull", "PromoFull", "Price", "Promo"):
    c = sorted(n for n in names if re.match(r"/?" + kind + r"\d", n))
    print(kind, len(c), c[:2], c[-2:])
stores = sorted({re.match(r"/?PriceFull\d{13}-(\d+)-", n).group(1) for n in names if re.match(r"/?PriceFull\d{13}-(\d+)-", n)})
print("stores with PriceFull", len(stores), stores[:40])

def show(kind, chars):
    c = sorted(n for n in names if re.match(r"/?" + kind + r"\d", n))
    if not c:
        print("none for", kind); return
    buf = io.BytesIO(); ftp.retrbinary("RETR " + c[-1], buf.write); raw = buf.getvalue()
    print("=====", c[-1], len(raw), raw[:4])
    if raw[:2] == b"PK":
        z = zipfile.ZipFile(io.BytesIO(raw)); data = z.read(z.namelist()[0])
    elif raw[:2] == b"\x1f\x8b":
        data = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
    else:
        data = raw
    for enc in ("utf-8-sig", "utf-16", "cp1255"):
        try:
            txt = data.decode(enc); break
        except Exception:  # noqa: BLE001
            continue
    print("bytes", len(data), "encoding", enc); print(txt[:chars]); print("...TAIL...", txt[-250:])
show("Stores", 700); show("PriceFull", 1900); show("PromoFull", 3200)
ftp.quit()
