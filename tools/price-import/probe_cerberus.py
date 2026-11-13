"""Read-only probe: structure of the files on the public FTP server."""
import gzip, io, re, sys, zipfile
from ftplib import FTP_TLS
HOST = "url.retail.publishedprices.co.il"
user = sys.argv[1]
ftp = FTP_TLS(HOST, user, "", timeout=60); ftp.prot_p(); ftp.trust_server_pasv_ipv4_address = True
names = ftp.nlst()
def show(prefix, chars, tail=200):
    c = sorted((n for n in names if n.startswith(prefix)), key=lambda n: n[-22:])
    if not c: print("none for", prefix); return
    buf = io.BytesIO(); ftp.retrbinary("RETR " + c[-1], buf.write); raw = buf.getvalue()
    data = gzip.GzipFile(fileobj=io.BytesIO(raw)).read() if raw[:2] == b"\x1f\x8b" else (zipfile.ZipFile(io.BytesIO(raw)).read(zipfile.ZipFile(io.BytesIO(raw)).namelist()[0]) if raw[:2] == b"PK" else raw)
    for enc in ("utf-8-sig", "utf-16", "cp1255"):
        try: txt = data.decode(enc); break
        except Exception: continue
    print("=====", c[-1], "raw", len(raw), raw[:3], "xml", len(data), enc)
    print(re.sub(r">\s+<", "><", txt[:chars])); print("...TAIL...", re.sub(r">\s+<", "><", txt[-tail:]))
show("Stores", 900); show("PriceFull", 1500); show("PromoFull", 2600)
