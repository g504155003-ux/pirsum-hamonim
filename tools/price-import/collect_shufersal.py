"""Bounded official-source download; does not write to any database."""
import datetime as dt
import gzip, io, json, re, sys, time
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlencode,urlsplit
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from parse_snapshot import NAME
PORTAL="https://prices.shufersal.co.il/"
HOST="pricesprodpublic.blob.core.windows.net"
class Links(HTMLParser):
    def __init__(self):super().__init__();self.files=[]
    def handle_starttag(self,tag,attrs):
        url=dict(attrs).get("href","");parts=urlsplit(url)
        if tag!="a" or parts.scheme!="https" or parts.hostname!=HOST:return
        name=parts.path.rsplit("/",1)[-1];match=NAME.fullmatch(name)
        if not match or match[2]!="7290027600007":return
        kind,chain,sub,branch,day,hour=match.groups()
        stamp=dt.datetime.strptime(day+hour,"%Y%m%d%H%M%S")
        self.files.append(dict(name=name,kind=kind,chain_id=chain,sub_chain_id=sub,branch_id=branch,source_time=stamp.isoformat(),url=url))
def fetch(url,limit):
    req=Request(url,headers={"User-Agent":"Pirsum-Hamonim Price Importer/1.0"})
    try:
        with urlopen(req,timeout=45) as response:
            body=response.read(limit+1)
    except HTTPError as error:
        stage="listing" if urlsplit(url).hostname=="prices.shufersal.co.il" else "blob"
        raise RuntimeError("Source "+stage+" HTTP "+str(error.code)) from None
    if len(body)>limit:raise ValueError("Source response exceeds size limit")
    return body
def collect(store,kind,out_dir,already_completed=None):
    if not re.fullmatch(r"\d+",store):raise ValueError("Invalid store")
    category={"PriceFull":2,"PromoFull":4}[kind]
    last=None
    for attempt in range(2):
        try:
            url=PORTAL+"FileObject/UpdateCategory?"+urlencode(dict(catID=category,storeId=int(store),sort="Time",sortdir="DESC"))
            parser=Links();parser.feed(fetch(url,2_000_000).decode("utf-8"))
            files=[x for x in parser.files if x["kind"]==kind and int(x["branch_id"])==int(store)]
            if not files:raise ValueError("No complete snapshot listed for branch")
            f=max(files,key=lambda x:x["source_time"])
            signed_url=f.pop("url")
            if already_completed and already_completed(f):
                return dict(f,skipped=True)
            compressed=fetch(signed_url,25_000_000)
            with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as source:xml=source.read(100_000_001)
            if len(xml)>100_000_000:raise ValueError("Expanded XML too large")
            folder=Path(out_dir);folder.mkdir(parents=True,exist_ok=True)
            xmlpath=folder/(f["name"]+".xml");xmlpath.write_bytes(xml)
            f["xmlPath"]=str(xmlpath)
            (folder/(f["name"]+".json")).write_text(json.dumps(f))
            return f
        except Exception as error:
            last=error
            if attempt==0:time.sleep(2)
    # Do not log signed URLs or their query strings.
    raise RuntimeError("Source download failed after two attempts: "+(str(last) if isinstance(last,RuntimeError) else type(last).__name__))
if __name__=="__main__":
    print(json.dumps(collect(*sys.argv[1:]),ensure_ascii=False))
