"""AWS Lambda (Tel Aviv, il-central-1) relay for Netiv HaChesed's public price files.

The chain's downloads site answers only to addresses in Israel. This function, called through its Function URL
by the importer, fetches one page of that site and returns it unchanged. It can reach nothing else: only the
day listing and the file download path of that one host, and only for callers holding the shared token.
Environment: RELAY_TOKEN (long random text, the same value as the IL_RELAY_TOKEN secret in GitHub).
Settings: Python 3.12, timeout 30 seconds, memory 256 MB.
"""
import base64, hmac, os, re
from urllib.request import Request, urlopen

HOST = "https://app.netiv-hesed.com"
ALLOWED = re.compile(r"^/(\?Date=\d{4}-\d{2}-\d{2}|Prices/Download\?fileName=[A-Za-z0-9.\-]{10,80})$")
MAX_BYTES = 4_000_000


def reply(status, body=b"", kind="text/plain"):
    return {"statusCode": status, "headers": {"Content-Type": kind}, "isBase64Encoded": True,
            "body": base64.b64encode(body).decode()}


def handler(event, context):
    token = os.environ.get("RELAY_TOKEN", "")
    given = (event.get("headers") or {}).get("x-relay-token", "")
    if len(token) < 24 or not hmac.compare_digest(token.encode(), given.encode()):
        return reply(403)
    path = (event.get("queryStringParameters") or {}).get("path", "")
    if not ALLOWED.fullmatch(path):
        return reply(400)
    try:
        request = Request(HOST + path, headers={"User-Agent": "Pirsum-Hamonim Price Importer/2.0"})
        with urlopen(request, timeout=25) as r:
            body = r.read(MAX_BYTES + 1)
            kind = r.headers.get("Content-Type") or "application/octet-stream"
    except Exception as error:  # noqa: BLE001 - the caller only needs to know it failed
        return reply(502, type(error).__name__.encode())
    if len(body) > MAX_BYTES:
        return reply(413)
    return reply(200, body, kind)
