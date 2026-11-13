"""One-off feasibility probe: for a sample of our barcodes, is a product image available
(a) on the chain's own online shop and (b) on Open Food Facts? Read-only, stores nothing."""
import json, random, re, sys, time
from collections import Counter
from urllib.request import Request, urlopen

API = "https://cjwaywprzeirpiwdocaj.supabase.co/rest/v1/rpc/price_v2_catalog"
KEY = "sb_publishable_ZmWO1jxpFJy60R9OzxA9Kg_RG7h2cHO"      # public browser key, read-only
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"


def get(url, data=None, headers=None, timeout=30):
    req = Request(url, data=data, headers=dict({"User-Agent": UA, "Accept-Language": "he"}, **(headers or {})))
    try:
        with urlopen(req, timeout=timeout) as r:
            return r.status, r.read(3_000_000)
    except Exception as error:  # noqa: BLE001
        return getattr(error, "code", 0) or type(error).__name__, b""


def sample(n):
    random.seed(20261113)
    out = {}
    for offset in random.sample(range(0, 38000, 40), 14):
        body = json.dumps(dict(p_query="", p_mode="branch", p_limit=40, p_offset=offset)).encode()
        status, raw = get(API, body, {"apikey": KEY, "Content-Type": "application/json"})
        if status != 200:
            print("catalog", status); continue
        for p in json.loads(raw)["results"]:
            if p.get("shared_barcode"):
                out[p["barcode"]] = p["product_name"]
    codes = sorted(out)
    random.shuffle(codes)
    return [(c, out[c]) for c in codes[:n]]


def shufersal(code):
    for url in (f"https://www.shufersal.co.il/online/he/p/P_{code}/json", f"https://www.shufersal.co.il/online/he/p/P_{code}"):
        status, raw = get(url)
        text = raw.decode("utf-8", "replace")
        found = re.findall(r"https://res\.cloudinary\.com/shufersal/[^\"'\\\s)]+?P_" + code + r"[^\"'\\\s)]*", text)
        if found:
            return status, sorted(set(found), key=len)[0], url.endswith("/json")
        if status != 200:
            last = status
        else:
            last = "no-image"
    return last, None, False


def off(code):
    status, raw = get(f"https://world.openfoodfacts.org/api/v2/product/{code}.json?fields=image_front_small_url,image_front_url",
                      headers={"User-Agent": "PirsumHamonimProbe/1.0 (price comparison feasibility)"})
    if status != 200:
        return status, None
    product = json.loads(raw).get("product") or {}
    return status, product.get("image_front_small_url") or product.get("image_front_url")


def main():
    items = sample(int(sys.argv[1]) if len(sys.argv) > 1 else 200)
    print("sample", len(items))
    s_status, o_status = Counter(), Counter()
    s_hit = o_hit = both = israeli = israeli_s = israeli_o = 0
    shapes, examples, via_json = Counter(), [], 0
    for index, (code, name) in enumerate(items):
        st, url, js = shufersal(code)
        s_status[str(st)] += 1
        ost, ourl = off(code)
        o_status[str(ost)] += 1
        il = code.startswith("729")
        israeli += il
        if url:
            s_hit += 1; israeli_s += il; via_json += js
            shapes[re.sub(r"\d+", "N", url.split("/shufersal/")[1].replace(code, "{BARCODE}"))[:110]] += 1
            if len(examples) < 6: examples.append(url)
        if ourl:
            o_hit += 1; israeli_o += il
            if len(examples) < 9 and o_hit <= 3: examples.append(ourl)
        both += bool(url and ourl)
        time.sleep(0.7)
        if index % 40 == 39: print("  done", index + 1, "shufersal", s_hit, "off", o_hit, flush=True)
    print(json.dumps(dict(sample=len(items), israeli_barcodes=israeli,
        shufersal_images=s_hit, shufersal_on_israeli=israeli_s, shufersal_http=dict(s_status), found_via_json=via_json,
        off_images=o_hit, off_on_israeli=israeli_o, off_http=dict(o_status), in_both=both,
        url_shapes=shapes.most_common(6), examples=examples), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
