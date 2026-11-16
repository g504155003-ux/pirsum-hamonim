import urllib.request, urllib.error, datetime as dt
today = dt.date.today()
urls = ["https://app.netiv-hesed.com/?Date=" + (today - dt.timedelta(days=d)).isoformat() for d in (0, 1, 2)]
urls += ["http://app.netiv-hesed.com/", "https://netiv-hesed.com/", "https://www.netiv-hesed.com/"]
for url in urls:
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"}), timeout=40)
        print("OK", url, r.status, r.headers.get("Server"), len(r.read(200000)))
    except urllib.error.HTTPError as e:
        body = e.read(6000).decode("utf-8", "replace")
        import re
        print("HTTP", url, e.code, e.headers.get("Server"), re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body))[-700:])
    except Exception as e:
        print("ERR", url, type(e).__name__, e)
