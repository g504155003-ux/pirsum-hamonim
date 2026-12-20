"""Daily grouped import of a whole chain. GitHub OIDC authenticated; no stored secret.

  python3 sync_chain.py --dry-run     download, group, print counts; nothing is uploaded
  python3 sync_chain.py               the same, then replace the chain's snapshot atomically
"""
import concurrent.futures as cf
import datetime as dt
import json, os, sys, time
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import chains
from chain_model import ChainModel

ENDPOINT = "https://cjwaywprzeirpiwdocaj.supabase.co/functions/v1/price-import-v2"
AUDIENCE = "pirsum-hamonim-price-import"
MAX_FAILED_SHARE = 0.05          # more missing stores than this: keep yesterday's snapshot
CHUNK_BYTES = 2_000_000   # smaller requests: the gateway ran out of memory on 4 MB batches (Shufersal, 1.12.2026)
# A job may spend at most this long waiting on a failing gateway (failed attempts + pauses) before it gives up.
# Without a cap, 7 attempts of up to 120 s + 30 s pauses kept a job alive for ~18 minutes of billed Actions time
# for a database that was not answering. The next scheduled run imports the chain again.
GATEWAY_WAIT_BUDGET = 420
TABLES =("stores", "products", "chain_items", "product_tags", "sets", "prices", "promotions", "item_attrs", "promo_items")
UNCOUNTED = ("product_tags",)      # shared across runs, so not part of the run's row check


COVERAGE = "https://cjwaywprzeirpiwdocaj.supabase.co/rest/v1/rpc/price_v2_coverage"
PUBLIC_KEY = "sb_publishable_ZmWO1jxpFJy60R9OzxA9Kg_RG7h2cHO"      # the site's public read-only key


def imported_times(chain_id):
    """Newest price/promotion file times and the store count already in the database for this chain
    (None, None, 0 if unknown)."""
    try:
        request = Request(COVERAGE, data=b"{}", headers={"apikey": PUBLIC_KEY, "Content-Type": "application/json"})
        with urlopen(request, timeout=30) as r:
            for chain in json.load(r).get("chains", []):
                if chain.get("chain_id") == chain_id:
                    return chain.get("price_time"), chain.get("promo_time"), int(chain.get("stores") or 0)
    except Exception as error:  # noqa: BLE001 - when unsure, import
        print("coverage check unavailable: " + type(error).__name__, file=sys.stderr)
    return None, None, 0


MIN_PUBLISHED_SHARE = 0.8        # fewer stores than this share of what we hold: the chain is still publishing


def still_publishing(source, have):
    """Chains upload store by store. Importing while most stores are missing would replace a full
    snapshot with a fragment, so wait for a later run instead."""
    published = len(source.discover("PriceFull"))
    if have[2] and 0 < published < have[2] * MIN_PUBLISHED_SHARE:
        print(f"Only {published} of {have[2]} stores have published so far; waiting for the rest", flush=True)
        return True
    return False


def nothing_new(source, have):
    """True when the newest published files are the ones already imported."""
    if not have[0]:
        return False
    newest = [max((f["source_time"] for f in source.discover(kind)), default="") for kind in ("PriceFull", "PromoFull")]
    print(f"newest published: prices {newest[0] or '-'}, promotions {newest[1] or '-'}; imported: {have[0]}, {have[1]}", flush=True)
    return bool(newest[0]) and newest[0] <= have[0] and newest[1] <= (have[1] or "")


class Gateway:
    def __init__(self):
        self.token, self.renew_at = None, 0
        self.wasted = 0.0            # seconds spent on failed attempts and pauses, across all calls of this job

    def renew(self, force=False):
        """GitHub's sign-in token lasts only a few minutes; get a fresh one before it runs out."""
        if force or time.monotonic() >= self.renew_at:
            url = os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"]
            url += ("&" if "?" in url else "?") + urlencode({"audience": AUDIENCE})
            request = Request(url, headers={"Authorization": "Bearer " + os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
            with urlopen(request, timeout=30) as r:
                self.token = json.load(r)["value"]
            self.renew_at = time.monotonic() + 120

    def call(self, body):
        self.renew()
        renewed = False
        raw = json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode()
        last, attempts, slow = None, 3, False
        attempt = 0
        while attempt < attempts:
            self.renew()      # a call that keeps retrying for minutes must not go on with an expired token (20.12.2026)
            request = Request(ENDPOINT, data=raw, headers={"Authorization": "Bearer " + self.token,
                                                           "Content-Type": "application/json"})
            started = time.monotonic()
            try:
                with urlopen(request, timeout=120) as r:
                    return json.load(r)
            except HTTPError as error:
                detail = error.read(600).decode(errors="replace")      # fixed gateway codes only
                last = RuntimeError("Gateway HTTP " + str(error.code) + ": " + detail)
                if error.code == 401 and not renewed:
                    self.renew(force=True)
                    renewed = True
                    continue
                if error.code < 500:
                    break
                # The database is restarting, reloading its schema (PGRST002) or too busy to answer in time
                # (database_unavailable): this passes in a minute or two, so wait longer and try more times.
                # Every gateway action is safe to repeat.
                if ("PGRST002" in detail or "schema cache" in detail or "database_unavailable" in detail
                        or "WORKER_RESOURCE_LIMIT" in detail or error.code in (504, 546)):
                    slow, attempts = True, 7
            except Exception as error:  # noqa: BLE001
                last = RuntimeError("Gateway " + type(error).__name__)
            attempt += 1
            self.wasted += time.monotonic() - started
            if attempt < attempts:
                pause = 30 if slow else 3 * attempt
                if self.wasted + pause > GATEWAY_WAIT_BUDGET:
                    raise RuntimeError("Gateway unavailable for %d s; giving up so the job does not burn Actions "
                                       "minutes (last error: %s)" % (self.wasted, last))
                self.wasted += pause
                time.sleep(pause)
        raise last


def chunks(rows):
    batch, size = [], 0
    for row in rows:
        cost = len(json.dumps(row, ensure_ascii=False))
        if batch and (size + cost > CHUNK_BYTES or len(batch) >= 8000):
            yield batch
            batch, size = [], 0
        batch.append(row)
        size += cost
    if batch:
        yield batch


def collect(source, model, kind, adder, limit=None):
    files = source.discover(kind)
    if limit:
        files = files[:limit]
    print(f"{kind}: {len(files)} stores listed", flush=True)
    failed = 0

    def get(f):
        try:
            return source.download(f)
        except Exception as error:  # noqa: BLE001
            print("  download failed: " + type(error).__name__, file=sys.stderr, flush=True)
            return None

    with cf.ThreadPoolExecutor(6) as pool:
        for start in range(0, len(files), 8):
            part = files[start:start + 8]
            for f, xml in zip(part, pool.map(get, part)):
                try:
                    if xml is None:
                        raise ValueError("download")
                    adder(xml, f)
                except Exception as error:  # noqa: BLE001
                    failed += 1
                    print(f"  skipped {f['name']}: {type(error).__name__}", file=sys.stderr, flush=True)
    return len(files), failed


CLOSED_AFTER_DAYS = 7   # a store whose newest price file is this much older than the chain's newest is treated as closed


def skip_closed_stores(source):
    """Chains keep the last files of closed branches on their sites for months (Shufersal: since July).
    Leave out every store whose newest price file is CLOSED_AFTER_DAYS older than the chain's newest one,
    with its promotions; it comes back by itself once it publishes again."""
    listed = source.discover

    def key(f):
        return (str(f.get("sub") or ""), str(f.get("branch") or "").lstrip("0"))

    found = []

    def closed():
        if found:
            return found[0]
        prices = listed("PriceFull")
        if not prices:
            return set()
        newest = max(dt.datetime.fromisoformat(f["source_time"]) for f in prices)
        limit = (newest - dt.timedelta(days=CLOSED_AFTER_DAYS)).isoformat()
        found.append({key(f) for f in prices if f["source_time"] < limit})
        return found[0]

    def discover(kind):
        gone = closed()
        files = listed(kind)
        if gone:
            print(f"{kind}: left out {len(gone)} stores that stopped publishing over {CLOSED_AFTER_DAYS} days ago", flush=True)
        return [f for f in files if key(f) not in gone]

    source.discover = discover


STALE_AFTER_HOURS = 24


def recent(price_time):
    """True when the chain's stored prices are less than STALE_AFTER_HOURS old (times are Israel local time)."""
    if not price_time:
        return False
    try:
        from zoneinfo import ZoneInfo
        now = dt.datetime.now(ZoneInfo("Asia/Jerusalem")).replace(tzinfo=None)
        return now - dt.datetime.fromisoformat(str(price_time)[:19]) < dt.timedelta(hours=STALE_AFTER_HOURS)
    except Exception:  # noqa: BLE001 - when unsure, fail loudly as before
        return False


def main():
    dry = "--dry-run" in sys.argv
    limit = int(sys.argv[sys.argv.index("--max-stores") + 1]) if "--max-stores" in sys.argv else None
    chain = sys.argv[sys.argv.index("--chain") + 1] if "--chain" in sys.argv else "shufersal"
    source = chains.get(chain)
    skip_closed_stores(source)
    if getattr(source, "NEEDS_RELAY", False) and not os.environ.get("IL_RELAY_URL"):
        relay = Gateway().call({"action": "relay_config"})          # kept in the database, not in the repo
        if relay.get("url") and relay.get("token"):
            os.environ["IL_RELAY_URL"], os.environ["IL_RELAY_TOKEN"] = relay["url"], relay["token"]
    have = (None, None, 0)
    if not dry and not limit and "--force" not in sys.argv:
        have = imported_times(source.CHAIN_ID)
        try:
            if nothing_new(source, have):
                print("The published files are already imported; nothing to do", flush=True)
                return
            if still_publishing(source, have):
                return
        except Exception as error:  # noqa: BLE001
            # The chain's own server did not answer (Osher Ad and Rami Levy, 20.12.2026). The stored prices stay;
            # a warning while they are under a day old, a failed job after that.
            if recent(have[0]):
                print(f"::warning::{chain}: the chain's server did not answer ({type(error).__name__}); "
                      f"the stored prices from {have[0]} stay", flush=True)
                return
            raise
    model = ChainModel(source.CHAIN_ID, source.CHAIN_NAME, markings=getattr(source, "MARKINGS", False),
                       nationwide=getattr(source, "NATIONWIDE", False))
    listed_p, failed_p = collect(source, model, "PriceFull", model.add_price_file, limit)
    listed_m, failed_m = collect(source, model, "PromoFull", model.add_promo_file, limit)
    try:
        named = model.add_store_details(source.stores_xml())
    except Exception as error:  # noqa: BLE001
        named = 0
        print("stores file unavailable: " + type(error).__name__, file=sys.stderr)
    past = 0
    if hasattr(source, "past_price_lists") and model.markings:
        for f in source.past_price_lists():
            try:
                past += model.add_past_markings(source.download(f))
            except Exception as error:  # noqa: BLE001 - history is a bonus, never a reason to fail
                print("  earlier list skipped: " + type(error).__name__, file=sys.stderr)
        print(f"kashrut markings found in earlier price lists: {past}", flush=True)
    data = model.build()
    counts = {t: len(data[t]) for t in TABLES if t not in UNCOUNTED}
    report = dict(chain=chain, stores_listed=listed_p, price_files_failed=failed_p, promo_files_listed=listed_m,
                  promo_files_failed=failed_m, stores_named=named, rows=counts,
                  broad_promotions=data["broad_promotions"],
                  promo_item_rows_dropped_as_broad=data["promo_item_rows_dropped_as_broad"],
                  payload_megabytes={t: round(len(json.dumps(data[t], ensure_ascii=False)) / 1e6, 1) for t in TABLES},
                  source=model.stats)
    print(json.dumps(report, ensure_ascii=False, indent=2), flush=True)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a") as fh:
            fh.write("### Chain import " + ("(dry run)" if dry else "") + "\n\n```json\n"
                     + json.dumps(report, ensure_ascii=False, indent=2) + "\n```\n")
    if listed_p and not counts["prices"]:
        # a weekly sale between two sales publishes an empty list: the last sale stays on display
        print("The published price list is empty; the existing snapshot is kept", flush=True)
        return
    if not listed_p:
        # e.g. the chain has not published today's files yet: nothing to replace, not an error
        print("No complete price files are published right now; the existing snapshot is kept", flush=True)
        if "--require-files" in sys.argv:
            raise SystemExit(1)
        return
    if failed_p > listed_p * MAX_FAILED_SHARE or failed_m > max(listed_m, 1) * MAX_FAILED_SHARE:
        message = "Too many source files failed; the existing snapshot is kept"
        if recent(have[0]):
            # The chain itself published broken files (e.g. Osher Ad, 19.12.2026); yesterday's prices stay on the
            # site, so this is a warning, not a failed job and an e-mail. Fails once the data is over a day old.
            print(f"::warning::{chain}: {message} (stored prices are from {have[0]})", flush=True)
            return
        raise SystemExit(message)
    if dry or limit:
        return
    gateway = Gateway()
    run = gateway.call(dict(action="begin", chain_id=source.CHAIN_ID, name=source.CHAIN_NAME))["run_id"]
    for table in TABLES:
        for batch in chunks(data[table]):
            gateway.call(dict(action="load", run_id=run, table=table, rows=batch))
        print(f"  uploaded {table}: {len(data[table])}", flush=True)
    result = gateway.call(dict(action="finish", run_id=run, counts=counts, summary=report))
    print(json.dumps(result), flush=True)
    for table in TABLES + ("run_products",):
        gateway.call(dict(action="cleanup", chain_id=source.CHAIN_ID, table=table))
    print("previous snapshot removed", flush=True)


if __name__ == "__main__":
    main()
