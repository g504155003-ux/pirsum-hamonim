"""Parse downloaded snapshots in CI; print only file identities and row counts."""
import json,sys
from pathlib import Path
from parse_snapshot import parse_snapshot
def main(folder):
    files=sorted(Path(folder).glob("*.gz.json"))
    if len(files)!=2:raise ValueError("Expected one price and one promotion snapshot")
    kinds=set()
    for path in files:
        meta=json.loads(path.read_text())
        payload=parse_snapshot(Path(meta["xmlPath"]).read_bytes(),meta["name"])
        kinds.add(payload["p_meta"]["kind"])
        print(json.dumps(payload["p_meta"],ensure_ascii=False))
    if kinds!={"PriceFull","PromoFull"}:raise ValueError("Missing snapshot type")
if __name__=="__main__":main(sys.argv[1])
