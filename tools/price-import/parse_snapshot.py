"""Strict XML-to-snapshot conversion. No database calls or network access."""
import datetime as dt
import decimal
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo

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
    if kind == "PromoFull":
        container=root.find("Promotions")
        if container is None: raise ValueError("Missing Promotions")
        def tree(node):
            if not list(node): return (node.text or "").strip() or None
            result={}
            for child in node:
                value=tree(child)
                if value is None: continue
                result.setdefault(child.tag,[]).append(value)
            return {k:(v if k in ("Group","PromotionItem") or len(v)>1 else v[0]) for k,v in result.items()}
        def local_time(value):
            if not value: raise ValueError("Missing promotion date")
            parsed=dt.datetime.fromisoformat(value)
            if parsed.tzinfo is None: parsed=parsed.replace(tzinfo=ZoneInfo("Asia/Jerusalem"))
            return parsed.isoformat()
        children=list(container)
        if any(child.tag != "Promotion" for child in children):
            raise ValueError("Unexpected promotion element; refusing snapshot replacement")
        count=container.get("Count")
        if count is not None and int(count)!=len(children): raise ValueError("Count mismatch")
        rows=[];seen=set()
        for promo in children:
            pid=val(promo,"PromotionID");description=val(promo,"PromotionDescription")
            if not pid or not description or pid in seen: raise ValueError("Missing/duplicate promotion identity")
            seen.add(pid)
            items=promo.findall("./Groups/Group/PromotionItems/PromotionItem")
            codes=set()
            for item in items:
                code=val(item,"ItemCode")
                if not code: raise ValueError("Promotion item missing code")
                codes.add(code)
            starts=local_time(val(promo,"PromotionStartDateTime"))
            ends=local_time(val(promo,"PromotionEndDateTime"))
            if dt.datetime.fromisoformat(ends)<dt.datetime.fromisoformat(starts): raise ValueError("Inverted promotion dates")
            rows.append(dict(promotion_id=pid,description=description,starts_at=starts,ends_at=ends,
                terms=tree(promo),item_codes=sorted(codes)))
        return dict(p_meta=dict(chain_id=chain,sub_chain_id=sub,branch_id=branch,kind=kind,
            file_name=filename,source_time=source_time,sha256=hashlib.sha256(xml_bytes).hexdigest(),
            row_count=len(rows)),p_rows=rows)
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
