"""Diagnostic: is the image CDN reachable, and does a URL work without the per-product prefix?"""
import sys
sys.path.insert(0, "tools/price-import")
from probe_images import get
B = "https://res.cloudinary.com/shufersal/image/upload/f_auto,q_auto/v1551800922/prod/product_images/"
tests = [("known zoom", B + "products_zoom/IIS46_Z_P_7290020216953_1.png"),
         ("known medium guess", B + "products_medium/IIS46_M_P_7290020216953_1.png"),
         ("known 3", B + "products_medium/SXW30_M_P_7290014002203_1.png"),
         ("no prefix zoom", B + "products_zoom/Z_P_7290020216953_1.png"),
         ("no prefix plain", B + "products_zoom/P_7290020216953_1.png"),
         ("no version", "https://res.cloudinary.com/shufersal/image/upload/prod/product_images/products_zoom/IIS46_Z_P_7290020216953_1.png"),
         ("wrong prefix", B + "products_zoom/OWB44_Z_P_7290020216953_1.png"),
         ("small transform", "https://res.cloudinary.com/shufersal/image/upload/f_auto,q_auto,w_160/prod/product_images/products_zoom/IIS46_Z_P_7290020216953_1.png")]
for name, url in tests:
    status, raw = get(url)
    print(f"{name:20} {status} {len(raw)} bytes")
