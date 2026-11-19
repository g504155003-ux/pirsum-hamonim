"""Temporary: how many of our barcodes have a picture on Open Food Facts (and its sister databases)."""
import json, time, urllib.request, urllib.error
CODES = open(__file__.rsplit("/", 1)[0] + "/off_codes.txt").read().strip().split(",")
UA = {"User-Agent": "PirsumHamonim-PriceCompare/0.1 (coverage test; github.com/g504155003-ux)"}
HOSTS = ["world.openfoodfacts.org", "world.openbeautyfacts.org", "world.openproductsfacts.org"]
st, found, img, il, il_img, ex = {}, {}, {}, 0, 0, []
for code in CODES:
    is_il = code.startswith("729"); il += is_il
    for host in HOSTS:
        url = f"https://{host}/api/v2/product/{code}?fields=code,product_name,image_front_small_url"
        data = None
        for attempt in range(4):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                    data = json.load(r); st[200] = st.get(200, 0) + 1; break
            except urllib.error.HTTPError as e:
                st[e.code] = st.get(e.code, 0) + 1
                if e.code == 404:
                    data = {}; break
                time.sleep(5 * (attempt + 1))
            except Exception:
                st["net"] = st.get("net", 0) + 1; time.sleep(5)
        time.sleep(0.7)
        if data and data.get("status") == 1:
            found[host] = found.get(host, 0) + 1
            u = (data.get("product") or {}).get("image_front_small_url")
            if u:
                img[host] = img.get(host, 0) + 1; il_img += is_il
                if len(ex) < 8: ex.append([code, (data.get("product") or {}).get("product_name"), u])
            break
total_img = sum(img.values())
print(json.dumps({"n": len(CODES), "israeli": il, "found": found, "with_image": img, "total_with_image": total_img,
                  "israeli_with_image": il_img, "statuses": st, "examples": ex}, ensure_ascii=False, indent=1))
