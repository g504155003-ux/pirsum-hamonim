"""Read-only probe: why does the data channel of the public FTP server not open?"""
import socket, sys, time
from ftplib import FTP_TLS
HOST = "url.retail.publishedprices.co.il"
print("resolved", socket.gethostbyname_ex(HOST)[2])
for trust in (False, True):
    try:
        ftp = FTP_TLS(HOST, sys.argv[1], "", timeout=25)
        ftp.prot_p()
        ftp.trust_server_pasv_ipv4_address = trust
        print("--- trust server address:", trust, "| peer", ftp.sock.getpeername()[0])
        print("FEAT", ftp.sendcmd("FEAT").replace("\n", " | ")[:300])
        print("PASV", ftp.sendcmd("PASV"))
        try:
            print("EPSV", ftp.sendcmd("EPSV"))
        except Exception as error:  # noqa: BLE001
            print("EPSV failed", error)
        started = time.time()
        try:
            names = ftp.nlst()
            print("LIST OK", len(names), names[:3])
        except Exception as error:  # noqa: BLE001
            print("list failed", type(error).__name__, round(time.time() - started, 1), "s")
        ftp.close()
    except Exception as error:  # noqa: BLE001
        print("connect failed", type(error).__name__, error)
