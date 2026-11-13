"""Read-only probe: which file kinds does each public account hold right now?"""
import re, sys
from collections import Counter
from ftplib import FTP_TLS
HOST = "url.retail.publishedprices.co.il"
for user in sys.argv[1:]:
    try:
        ftp = FTP_TLS(HOST, user, "", timeout=40)
        ftp.prot_p(); ftp.trust_server_pasv_ipv4_address = True
        names = ftp.nlst()
        kinds = Counter((re.match(r"[A-Za-z]+", n) or [""])[0] if re.match(r"[A-Za-z]+", n) else "?" for n in names)
        stamps = sorted(m.group(1) for n in names for m in [re.search(r"-(\d{8})-?\d{4,6}\.", n)] if m)
        full = sorted(n for n in names if n.startswith("PriceFull"))
        print(user, len(names), dict(kinds), "dates", stamps[:1], stamps[-1:], "| last PriceFull", full[-1:])
        ftp.close()
    except Exception as error:  # noqa: BLE001
        print(user, "failed", type(error).__name__, str(error)[:80])
