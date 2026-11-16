"""Grouped chain snapshot: one product per barcode, one row per distinct price.

Pure data shaping. No network and no database access in this module.
"""
import hashlib
import json
import os
import re
import xml.etree.ElementTree as ET

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cities.json"), encoding="utf-8") as _fh:
    CITIES = json.load(_fh)          # official settlement code -> name (data.gov.il)


def city_name(value):
    """Chains publish either the official settlement code or free text."""
    value = re.sub(r"\s+", " ", (value or "")).strip()
    if value.isdigit():
        return CITIES.get(str(int(value)))
    return value or None

ITEM_ATTRS = ("RewardType", "MinQty", "MaxQty", "DiscountRate", "DiscountedPrice",
              "DiscountedPricePerMida", "bIsWeighted", "IsGiftItem")
BROAD_PROMOTION = 1000          # more products than this = store-wide benefit, items not listed


def norm_id(value):
    value = (value or "").strip()
    return str(int(value)) if value.isdigit() else value


def text(node, key):
    value = node.findtext(key)
    return value.strip() if value and value.strip() else ""


def known(value):
    """Chains write placeholders where they have no value."""
    return "" if value in ("לא ידוע", "---", "-", "כללי") else value


def number(value):
    """'כ1.2' (about 1.2), '1,5' and plain numbers; anything else is no number."""
    m = re.search(r"\d+(?:[.,]\d+)?", value or "")
    return float(m.group(0).replace(",", ".")) if m else None


def pack_size(quantity, unit_qty, weighted=False):
    """Content of one pack as (amount, 'kg' | 'l'), so prices of different pack sizes can be compared.
    A weighed item is priced per kilogram. Unknown or implausible sizes give (None, None)."""
    unit = (unit_qty or "").replace("'", "").replace('"', "").replace("״", "")
    if weighted:
        return 1.0, "kg"
    amount = number(quantity)
    if not amount:
        return None, None
    if "קילו" in unit or unit == "קג":
        kind = "kg"
    elif "גרם" in unit or unit in ("גר", "ג"):
        amount, kind = amount / 1000, "kg"
    elif "מיליליטר" in unit or unit in ("מל",):
        amount, kind = amount / 1000, "l"
    elif "ליטר" in unit:
        kind = "l"
    else:
        return None, None
    return (round(amount, 4), kind) if 0.001 <= amount <= 50 else (None, None)


# Markings some chains write inside braces in the item name.
KASHRUT_TAGS = {"לנדא": "לנדא", 'בד"ץ בית חלקיה': 'בד"ץ בית חלקיה', "לנדא-ב. חלקיה": "לנדא-ב. חלקיה"}
# The same supervising bodies written as plain words in the item name (most meat, fish and poultry).
# Only unambiguous wordings are listed; the name itself is left as the chain wrote it.
Q = r'["״”\']?'
KASHRUT_WORDS = [
    (re.compile(r"בית\s+חלקיה"), 'בד"ץ בית חלקיה'),
    (re.compile(r"(?<![א-ת])ה?עד" + Q + r"ח(?![א-ת])|העדה\s+החרדית"), 'בד"ץ העדה החרדית'),
    (re.compile(r"(?<![א-ת])לנדא(?![א-ת])"), "לנדא"),
    (re.compile(r"מחפוד"), "הרב מחפוד"),
    (re.compile(r"שארית\s+ישראל"), 'בד"ץ שארית ישראל'),
    (re.compile(r"(?<![א-ת])בעלז(?![א-ת])|מחזיקי\s+הדת"), 'בד"ץ מחזיקי הדת'),
    (re.compile(r"הרב\s+רובין"), "הרב רובין"),
    (re.compile(r"חת" + Q + r"ס(?![א-ת])|חתם\s+סופר"), "חתם סופר"),
]
SPECIAL_PRICE_TAGS = {"מ.מ.", "מ.מ"}
PRODUCTION_NOTE = re.compile(r"לאחר הפסח|מאינו יהודי")


def split_markings(name):
    """(name without the recognised markings, kashrut tags, chain-only tags dict).
    Markings we do not recognise stay in the name exactly as the chain wrote them."""
    kashrut, extra = [], {}
    def take(match):
        tag = match.group(1).strip()
        if tag in KASHRUT_TAGS:
            kashrut.append(KASHRUT_TAGS[tag]); return ""
        if tag in SPECIAL_PRICE_TAGS:
            extra["special_price"] = True; return ""
        if tag.isdigit():                                   # internal catalogue number
            return ""
        if PRODUCTION_NOTE.search(tag):
            extra.setdefault("notes", []).append(tag); return ""
        return match.group(0)
    clean = re.sub(r"\{([^{}]*)\}", take, name or "")
    clean = re.sub(r"\(\s*מ\.מ\.?\s*\)", lambda m: extra.__setitem__("special_price", True) or "", clean)
    for pattern, tag in KASHRUT_WORDS:
        if tag not in kashrut and pattern.search(clean):
            kashrut.append(tag)
    return re.sub(r"\s+", " ", clean).strip(" -"), kashrut, extra


def gtin_valid(digits):
    padded = digits.zfill(14)
    total = sum(int(c) * (3 if i % 2 == 0 else 1) for i, c in enumerate(padded[:13]))
    return (10 - total % 10) % 10 == int(padded[13])


def product_key(chain_id, code, item_type, weighted=False):
    """('', barcode) for a real retail barcode shared by every chain, otherwise
    (chain_id, 'type:code') so a chain's internal code never matches another chain's."""
    code = (code or "").strip()
    if item_type == "1" and code.isdigit():
        stripped = code.lstrip("0")
        size = len(stripped)
        in_store = (size in (12, 13) and stripped[0] == "2")       # variable-weight / in-store ranges
        if not in_store and gtin_valid(stripped) and (11 <= size <= 14 or (size == 8 and not weighted)):
            return ("", stripped)
    return (chain_id, (item_type or "?") + ":" + code)


class ChainModel:
    def __init__(self, chain_id, chain_name="", markings=False, nationwide=False):
        self.chain_id = chain_id
        self.chain_name = chain_name
        self.markings = markings        # the chain writes {markings} in item names
        self.nationwide = nationwide    # one price list for the whole country (no city)
        self.item_info = {}             # product idx -> [chain's own name, pack amount, pack unit, tags dict]
        self.kashrut = {}               # product idx -> set of kashrut tags
        self.past_kashrut = {}          # product key -> kashrut tags seen in the chain's earlier price lists
        self.stores = {}            # (sub, store) -> dict with store_no and file info
        self.products = {}          # key -> [idx, name, manufacturer, unit_qty, unit_of_measure, quantity, weighted]
        self.prices = {}            # product idx -> {(price, unit_price): mask}
        self.promo_ids = {}         # promotion id -> pid_no
        self.variants = {}          # (pid_no, digest) -> [header dict, mask, description, start, end]
        self.attr_ids = {}          # item attribute tuple -> attr_no
        self.items = {}             # (pid_no, group, product idx, attr_no) -> mask
        self.stats = dict(price_rows=0, duplicate_items=0, promo_rows=0, promo_item_refs=0,
                          promo_items_unknown_product=0)

    # ---- stores -------------------------------------------------------------
    def store(self, sub, store):
        key = (norm_id(sub), norm_id(store))
        if key not in self.stores:
            self.stores[key] = dict(store_no=len(self.stores))
        return self.stores[key]

    def add_store_details(self, xml_bytes):
        root = ET.fromstring(xml_bytes)
        found = 0
        sub_names = {}
        for sub in root.iter("SubChain"):
            sub_id, sub_name = norm_id(text(sub, "SubChainID")), text(sub, "SubChainName")
            if not sub_name or sub_name.isdigit():          # some chains publish "1" as the sub-chain name
                sub_name = self.chain_name
            sub_names[sub_id] = sub_name
            for node in sub.iter("Store"):
                key = (sub_id, norm_id(text(node, "StoreID")))
                if key not in self.stores:                  # sub-chain ids of the two files do not always agree
                    same = [k for k in self.stores if k[1] == key[1]]
                    if len(same) == 1:
                        key = same[0]
                if key in self.stores:
                    found += 1
                    self.stores[key].update(name=text(node, "StoreName"), sub_chain_name=sub_name,
                                            address=text(node, "Address"), city_code=text(node, "City"),
                                            zip=text(node, "ZIPCode"))
        for (sub_id, _store), info in self.stores.items():      # stores missing from the list keep their sub-chain name
            if not info.get("sub_chain_name") and sub_names.get(sub_id):
                info["sub_chain_name"] = sub_names[sub_id]
        return found

    # ---- prices -------------------------------------------------------------
    def add_price_file(self, xml_bytes, meta):
        root = ET.fromstring(xml_bytes)
        self._check_identity(root, meta)
        info = self.store(meta["sub"], meta["branch"])
        info.update(price_file=meta["name"], price_time=meta["source_time"])
        bit = 1 << info["store_no"]
        seen = set()
        for item in root.iter("Item"):
            code, price = text(item, "ItemCode"), text(item, "ItemPrice")
            if not code or not price:
                continue
            weighted = text(item, "bIsWeighted") == "1"
            key = product_key(self.chain_id, code, text(item, "ItemType"), weighted)
            name, kashrut, extra = text(item, "ItemName"), [], {}
            if self.markings:
                name, kashrut, extra = split_markings(name)
            if key in seen:                                 # the same product listed twice: keep its markings
                self.stats["duplicate_items"] += 1
                pidx = self.products[key][0]
                self.kashrut.setdefault(pidx, set()).update(kashrut)
                if extra and pidx in self.item_info:
                    self.item_info[pidx][3].update(extra)
                continue
            seen.add(key)
            record = self.products.get(key)
            if record is None:
                amount = number(text(item, "Quantity"))
                record = self.products[key] = [
                    len(self.products), name,
                    known(text(item, "ManufactureName") or text(item, "ManufacturerName")),
                    known(text(item, "UnitQty")), known(text(item, "UnitOfMeasure")).replace("null", ""),
                    amount if amount is not None else "", weighted]
            if record[0] not in self.item_info:
                qty, unit = pack_size(text(item, "Quantity"), text(item, "UnitQty"), weighted)
                self.item_info[record[0]] = [name, qty, unit, extra]
            if kashrut:
                self.kashrut.setdefault(record[0], set()).update(kashrut)
            slot = self.prices.setdefault(record[0], {})
            pk = (price, text(item, "UnitOfMeasurePrice"))
            slot[pk] = slot.get(pk, 0) | bit
            self.stats["price_rows"] += 1

    def add_past_markings(self, xml_bytes):
        """An earlier price list of the same chain: only its kashrut markings are kept."""
        found = 0
        for item in ET.fromstring(xml_bytes).iter("Item"):
            _name, kashrut, _extra = split_markings(text(item, "ItemName"))
            if kashrut and text(item, "ItemCode"):
                key = product_key(self.chain_id, text(item, "ItemCode"), text(item, "ItemType"), text(item, "bIsWeighted") == "1")
                self.past_kashrut.setdefault(key, set()).update(kashrut)
                found += 1
        return found

    # ---- promotions ---------------------------------------------------------
    def add_promo_file(self, xml_bytes, meta):
        root = ET.fromstring(xml_bytes)
        self._check_identity(root, meta)
        info = self.store(meta["sub"], meta["branch"])
        info.update(promo_file=meta["name"], promo_time=meta["source_time"])
        bit = 1 << info["store_no"]
        for promo in root.iter("Promotion"):
            pid = text(promo, "PromotionID")
            if not pid:
                continue
            self.stats["promo_rows"] += 1
            pid_no = self.promo_ids.setdefault(pid, len(self.promo_ids))
            header = {}
            groups = []
            for child in promo:
                if child.tag == "Groups":
                    for group in child.iter("Group"):
                        groups.append({g.tag: (g.text or "").strip() for g in group
                                       if g.tag != "PromotionItems" and (g.text or "").strip()})
                elif child.tag not in ("PromotionUpdateTime", "PromotionUpdateDate") and not len(child):
                    if (child.text or "").strip():
                        header[child.tag] = child.text.strip()
            header["Groups"] = groups
            digest = hashlib.sha1(repr(sorted(header.items(), key=lambda kv: kv[0])).encode()).digest()[:10]
            variant = self.variants.get((pid_no, digest))
            if variant is None:
                variant = self.variants[(pid_no, digest)] = [header, 0]
            variant[1] |= bit
            for group in promo.iter("Group"):
                gid = text(group, "GroupID") or "1"
                for item in group.iter("PromotionItem"):
                    self.stats["promo_item_refs"] += 1
                    key = product_key(self.chain_id, text(item, "ItemCode"), text(item, "ItemType"),
                                      text(item, "bIsWeighted") == "1")
                    record = self.products.get(key)
                    if record is None:
                        self.stats["promo_items_unknown_product"] += 1
                        continue
                    attrs = tuple(text(item, a) for a in ITEM_ATTRS)
                    attr_no = self.attr_ids.setdefault(attrs, len(self.attr_ids))
                    ikey = (pid_no, gid, record[0], attr_no)
                    self.items[ikey] = self.items.get(ikey, 0) | bit

    def _check_identity(self, root, meta):
        if meta.get("sub") is None:                         # file names of some chains carry no sub-chain
            meta["sub"] = text(root, "SubChainID") or "0"
        # Netiv HaChesed writes SubChainID 000 inside its promotion files; a zero sub-chain means "not stated".
        xml_sub = norm_id(text(root, "SubChainID"))
        sub_ok = xml_sub == norm_id(meta["sub"]) or xml_sub == norm_id("0")
        if text(root, "ChainID") != self.chain_id or not sub_ok \
                or norm_id(text(root, "StoreID")) != norm_id(meta["branch"]):
            raise ValueError("XML identity differs from filename")

    # ---- output -------------------------------------------------------------
    def build(self):
        """Rows ready for upload. Masks become numbered store sets shared by all tables."""
        width = (len(self.stores) + 7) // 8
        set_no = {}

        def sid(mask):
            if mask not in set_no:
                set_no[mask] = len(set_no)
            return set_no[mask]

        products_per_promo = {}
        for (pid_no, _gid, pidx, _attr) in self.items:
            products_per_promo.setdefault(pid_no, set()).add(pidx)
        broad = {p for p, members in products_per_promo.items() if len(members) > BROAD_PROMOTION}

        prices = [[pidx, price, unit or None, sid(mask)]
                  for pidx, slot in self.prices.items() for (price, unit), mask in slot.items()]
        pid_names = {no: pid for pid, no in self.promo_ids.items()}
        promotions = []
        for (pid_no, _digest), (header, mask) in self.variants.items():
            terms = dict(header)
            if pid_no in broad:
                terms["BroadPromotion"] = len(products_per_promo[pid_no])
            promotions.append([pid_no, pid_names[pid_no], terms.pop("PromotionDescription", ""),
                               terms.pop("PromotionStartDateTime", ""), terms.pop("PromotionEndDateTime", ""),
                               terms, sid(mask)])
        attr_rows = {no: dict((k, v) for k, v in zip(ITEM_ATTRS, attrs) if v)
                     for attrs, no in self.attr_ids.items()}
        items = [[pid_no, int(gid) if gid.isdigit() else 1, pidx, attr_no, sid(mask)]
                 for (pid_no, gid, pidx, attr_no), mask in self.items.items() if pid_no not in broad]
        used_attrs = {row[3] for row in items}
        stores = [[info["store_no"], sub, store, info.get("name") or "", info.get("sub_chain_name") or "",
                   info.get("city_code") or "", info.get("address") or "", info.get("zip") or "",
                   info.get("price_file"), info.get("price_time"), info.get("promo_file"), info.get("promo_time"),
                   city_name(info.get("city_code")), self.nationwide]
                  for (sub, store), info in sorted(self.stores.items(), key=lambda kv: kv[1]["store_no"])]
        sets = [[no, mask.to_bytes(width, "little").hex(), bin(mask).count("1")]
                for mask, no in set_no.items()]
        products = [[rec[0], scope, code, rec[1], rec[2], rec[3], rec[4], rec[5] if rec[5] != "" else None, rec[6]]
                    for (scope, code), rec in self.products.items()]
        chain_items = [[pidx, name, qty, unit, tags or None]
                       for pidx, (name, qty, unit, tags) in self.item_info.items()]
        keys = {rec[0]: key for key, rec in self.products.items()}
        tagged = {keys[pidx]: set(tags) for pidx, tags in self.kashrut.items()}
        for key, tags in self.past_kashrut.items():         # reported in earlier price lists of this chain
            tagged.setdefault(key, set()).update(tags)
        product_tags = [[scope, code, tag] for (scope, code), tags in sorted(tagged.items()) for tag in sorted(tags)]
        return dict(chain_items=chain_items, product_tags=product_tags,
                    stores=stores, products=products, sets=sets, prices=prices, promotions=promotions,
                    item_attrs=[[no, attr_rows[no]] for no in sorted(used_attrs)], promo_items=items,
                    broad_promotions=len(broad),
                    promo_item_rows_dropped_as_broad=len(self.items) - len(items))
