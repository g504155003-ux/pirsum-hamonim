"""Temporary read-only probe: official settlement code list (data.gov.il)."""
import json
from urllib.request import Request, urlopen
from urllib.parse import urlencode
UA = {"User-Agent": "datagov-external-client"}
def get(url):
    with urlopen(Request(url, headers=UA), timeout=60) as r:
        return json.load(r)
base = "https://data.gov.il/api/3/action/"
try:
    found = get(base + "package_search?" + urlencode({"q": "citiesandsettelments", "rows": 5}))
    for p in found["result"]["results"]:
        for res in p["resources"]:
            print("RESOURCE", p["name"], res["id"], res.get("format"), res.get("name"))
except Exception as e:
    print("SEARCH FAILED", type(e).__name__, e)
try:
    data = get(base + "datastore_search?" + urlencode({"resource_id": "5c78e9fa-c2e2-4771-93ff-7f400a12f7ba", "limit": 3000}))
    recs = data["result"]["records"]
    print("FIELDS", [f["id"] for f in data["result"]["fields"]], len(recs))
    for r in recs:
        vals = list(r.values())
        print("CITY|" + "|".join(str(r.get(k, "")).strip() for k in ("סמל_ישוב", "שם_ישוב")))
except Exception as e:
    print("DATASTORE FAILED", type(e).__name__, e)
