"""Temporary hourly watch: what does a chain's public account hold right now? Read-only, prints one line."""
import datetime as dt, json, sys
from zoneinfo import ZoneInfo
sys.path.insert(0, "tools/price-import")
import chains
from cerberus_source import parse_name
source = chains.get(sys.argv[1])
names = source.names()
out = dict(israel_time=dt.datetime.now(ZoneInfo("Asia/Jerusalem")).strftime("%Y-%m-%d %H:%M"), files=len(names))
for kind in ("PriceFull", "PromoFull"):
    times = sorted(f["source_time"] for f in (parse_name(n, source.CHAIN_ID) for n in names) if f and f["kind"] == kind)
    out[kind] = dict(count=len(times), oldest=times[0] if times else None, newest=times[-1] if times else None)
print("WATCH " + json.dumps(out))
