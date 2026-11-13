"""Diagnostic: what does the shop return for a product, and where are its image URLs?"""
import re, sys, json
sys.path.insert(0, "tools/price-import")
from probe_images import get
for code in ("7290020216953", "7290116936307"):
    for url in (f"https://www.shufersal.co.il/online/he/p/P_{code}/json", f"https://www.shufersal.co.il/online/he/p/P_{code}",
                f"https://www.shufersal.co.il/online/he/search/results?q={code}&limit=3"):
        status, raw = get(url)
        text = raw.decode("utf-8", "replace")
        imgs = sorted(set(re.findall(r"https?:[\\/]+[^\"'\s<>]+?\.(?:png|jpe?g|webp)[^\"'\s<>]{0,40}", text)))
        print("=====", url, status, len(text))
        print("title:", re.findall(r"<title>(.*?)</title>", text, re.S)[:1])
        print("images:", len(imgs)); [print("  ", i[:230]) for i in imgs if code in i or "product" in i.lower()][:8]
        print("has code:", text.count(code), "| cloudinary:", text.count("cloudinary"), "| snippet:", re.sub(r"\s+", " ", text[:300]))
