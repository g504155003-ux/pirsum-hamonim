"""Relay for Netiv HaChesed's public price files (Cloud Run, Tel Aviv me-west1).
Only the day listing and the file download of app.netiv-hesed.com, only for callers holding RELAY_TOKEN."""
import hmac, os, re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen

HOST = "https://app.netiv-hesed.com"
ALLOWED = re.compile(r"^/(\?Date=\d{4}-\d{2}-\d{2}|Prices/Download\?fileName=[A-Za-z0-9.\-]{10,80})$")
MAX_BYTES = 8_000_000
TOKEN = os.environ.get("RELAY_TOKEN", "")


class Relay(BaseHTTPRequestHandler):
    def send(self, status, body=b"", kind="text/plain"):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        given = self.headers.get("x-relay-token", "")
        if len(TOKEN) < 24 or not hmac.compare_digest(TOKEN.encode(), given.encode()):
            return self.send(403)
        path = (parse_qs(urlsplit(self.path).query).get("path") or [""])[0]
        if not ALLOWED.fullmatch(path):
            return self.send(400)
        try:
            request = Request(HOST + path, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"})
            with urlopen(request, timeout=40) as r:
                body = r.read(MAX_BYTES + 1)
                kind = r.headers.get("Content-Type") or "application/octet-stream"
        except Exception as error:  # noqa: BLE001
            code = getattr(error, "code", 502)
            return self.send(502, f"{type(error).__name__} {code}".encode())
        if len(body) > MAX_BYTES:
            return self.send(413)
        self.send(200, body, kind)

    def log_message(self, *args):
        pass


ThreadingHTTPServer(("", int(os.environ.get("PORT", "8080"))), Relay).serve_forever()
