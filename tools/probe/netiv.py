import urllib.request, urllib.error, socket
for url in ("https://app.netiv-hesed.com/", "https://app.netiv-hesed.com/robots.txt"):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"}), timeout=60)
        print("OK", url, r.status, dict(r.headers)); print(r.read(800))
    except urllib.error.HTTPError as e:
        print("HTTP", url, e.code, dict(e.headers)); print(e.read(1500))
    except Exception as e:
        print("ERR", url, type(e).__name__, e)
print(socket.gethostbyname_ex("app.netiv-hesed.com"))
