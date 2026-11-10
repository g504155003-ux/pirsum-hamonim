"""GitHub OIDC authenticated pilot. Never requires a Supabase secret in GitHub."""
import json, os, sys, tempfile, time
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError
from collect_shufersal import collect
from parse_snapshot import parse_snapshot

ENDPOINT="https://cjwaywprzeirpiwdocaj.supabase.co/functions/v1/price-import-gateway"
AUDIENCE="pirsum-hamonim-price-import"
class Gateway:
    def __init__(self): self.token=None;self.renew_at=0
    def call(self,body):
        if time.monotonic()>=self.renew_at:
            url=os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"]
            url+=("&" if "?" in url else "?")+urlencode({"audience":AUDIENCE})
            request=Request(url,headers={"Authorization":"Bearer "+os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
            with urlopen(request,timeout=30) as r:self.token=json.load(r)["value"]
            self.renew_at=time.monotonic()+120
        raw=json.dumps(body,ensure_ascii=False,separators=(",",":")).encode()
        if len(raw)>12_000_000:raise ValueError("Snapshot exceeds gateway bound")
        request=Request(ENDPOINT,data=raw,headers={"Authorization":"Bearer "+self.token,"Content-Type":"application/json"})
        try:
            with urlopen(request,timeout=60) as r:return json.load(r)
        except HTTPError as error:
            # Response contains only our gateway's fixed error codes, no credentials.
            detail=error.read(1000).decode(errors="replace")
            raise RuntimeError("Gateway HTTP "+str(error.code)+": "+detail) from None

def sync(gateway, verify_replay=False, stores=("12",)):
    summary=[]
    def completed(f):
        result=gateway.call({"action":"status","p_meta":dict(f,file_name=f["name"])})
        return result["completed"]
    with tempfile.TemporaryDirectory(prefix="price-sync-") as folder:
        for store in stores:
            for kind in ("PriceFull","PromoFull"):
                try:
                    f=collect(store,kind,folder,None if verify_replay else completed)
                    if f.get("skipped"):
                        summary.append({"branch_id":store,"kind":kind,"file_name":f["name"],"status":"skipped_before_download"})
                    else:
                        payload=parse_snapshot(Path(f["xmlPath"]).read_bytes(),f["name"])
                        result=gateway.call(dict(payload,action="import"))
                        summary.append(dict(result,branch_id=store,kind=kind,file_name=f["name"]))
                except Exception as error:
                    # Never discard the successful stage or prevent the other file type from updating.
                    summary.append({"branch_id":store,"kind":kind,"status":"failed","error_type":type(error).__name__})
                    print(kind+" failed: "+type(error).__name__,file=sys.stderr)
    return summary

def main():
    summary=sync(Gateway(),"--verify-replay" in sys.argv,stores=("12","95","96"))
    print(json.dumps(summary,ensure_ascii=False))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as report:
            report.write("### Shufersal pilot branches 012, 095, 096\n\n")
            for row in summary:
                report.write("- "+row.get("branch_id","")+" "+row["kind"]+": "+row["status"]+" ("+row.get("file_name","no completed file")+")\n")
    if any(row["status"]=="failed" for row in summary): raise SystemExit(1)
if __name__=="__main__":main()