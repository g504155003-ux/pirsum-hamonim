"""Strict XML-to-snapshot conversion. No database calls or network access."""
import datetime as dt
import decimal
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET

NAME = re.compile(r"^(PriceFull|PromoFull)(\d{13})-(\d+)-(\d+)-(\d{8})-(\d{6})\.gz$")
def parse_snapshot(xml_bytes, filename):
    m = NAME.fullmatch(filename)
    if not m:
        raise ValueError("Only complete snapshots are accepted")
    kind, chain, sub, branch, day, time = m.groups()
    source_time = dt.datetime.strptime(day+time, "%Y%m%d%H%M%S").isoformat()
    if b"<!DOCTYPE" in xml_bytes.upper() or b"<!ENTITY" in xml_bytes.upper():
        raise ValueError("DTD/entities are forbidden")
    root = ET.fromstring(xml_bytes)
    def val(node, key, default=None):
        text = node.findtext(key)
        return text.strip() if text and text.strip() else default
    for tag, expected in [("ChainID",chain),("SubChainID",sub),("StoreID",branch)]:
        if val(root,tag) != expected:
            raise ValueError("XML identity differs from filename: "+tag)
    def number(node, key, required=False):
        raw=val(node,key)
        if raw is None:
            if required: raise ValueError("Missing "+key)
            return None
        d=decimal.Decimal(raw)
        if not d.is_finite() or d < 0: raise ValueError("Invalid "+key)
        return str(d)
    if kind != "PriceFull":
        raise ValueError("Promotion XML support requires verified fixture")
    items=root.find("Items")
    if items is None: raise ValueError("Missing Items")
    children=items.findall("Item")
    count=items.get("Count")
    if count is not None and int(count)!=len(children): raise ValueError("Count mismatch")
    rows=[]; seen=set()
    for item in children:
        code=val(item,"ItemCode"); itype=val(item,"ItemType"); name=val(item,"ItemName")
        if not code or not itype or not name: raise ValueError("Missing identity/name")
        if (code,itype) in seen: raise ValueError("Duplicate item")
        seen.add((code,itype))
        updated=val(item,"PriceUpdateTime")
        if updated: dt.datetime.fromisoformat(updated)
        rows.append(dict(item_code=code,item_type=itype,name=name,
            manufacturer=val(item,"ManufactureName") or val(item,"ManufacturerName"),
            unit_qty=val(item,"UnitQty"),unit_of_measure=val(item,"UnitOfMeasure"),
            quantity=number(item,"Quantity"),is_weighted=val(item,"bIsWeighted")=="1",
            price=number(item,"ItemPrice",True),unit_price=number(item,"UnitOfMeasurePrice"),
            source_updated_at=updated))
    if not rows: raise ValueError("Empty price snapshot")
    return dict(p_meta=dict(chain_id=chain,sub_chain_id=sub,branch_id=branch,kind=kind,
        file_name=filename,source_time=source_time,sha256=hashlib.sha256(xml_bytes).hexdigest(),
        row_count=len(rows)),p_rows=rows)

if __name__=="__main__":
    with open(sys.argv[1],"rb") as f: raw=f.read(100_000_001)
    if len(raw)>100_000_000: raise ValueError("XML too large")
    print(json.dumps(parse_snapshot(raw,sys.argv[2]),ensure_ascii=False,separators=(",",":")))
