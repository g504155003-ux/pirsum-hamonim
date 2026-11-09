import {load} from "cheerio";
import {gunzipSync} from "node:zlib";
import {writeFile, mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {discoverFiles, selectLatestFull, publicMetadata} from "./shufersal-discovery.mjs";
const ROOT="https://prices.shufersal.co.il/";
async function get(url,headers={}) {
  const response=await fetch(url,{headers,signal:AbortSignal.timeout(20000),redirect:"error"});
  if(!response.ok) throw new Error("Source HTTP "+response.status);
  return response;
}
export async function collectSnapshot(storeId,kind,outDir) {
  if(!/^\d+$/.test(String(storeId))) throw new Error("Invalid branch");
  const category={PriceFull:2,PromoFull:4}[kind];
  if(!category) throw new Error("Only full snapshots supported");
  let lastError;
  for(let attempt=0;attempt<3;attempt++) {
    try {
      const root=await get(ROOT); const html=await root.text(); const $=load(html);
      const expected=kind==="PriceFull"?"PricesFull":"PromosFull";
      if($("#ddlCategory option").filter((_,e)=>$(e).attr("value")===String(category)).text().trim()!==expected)
        throw new Error("Portal category changed");
      const branchName=$("#ddlStore option").filter((_,e)=>Number($(e).attr("value"))===Number(storeId)).text().trim();
      if(!branchName) throw new Error("Branch absent from portal");
      const cookie=root.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");
      const url=ROOT+"FileObject/UpdateCategory?"+new URLSearchParams({catID:String(category),storeId:String(Number(storeId))});
      const listing=await get(url,{Cookie:cookie,Referer:ROOT,"X-Requested-With":"XMLHttpRequest"});
      const files=selectLatestFull(discoverFiles(await listing.text(),url)).filter(f=>f.type===kind&&Number(f.storeId)===Number(storeId));
      if(files.length!==1) throw new Error("Expected exactly one latest full snapshot for branch");
      const file=files[0]; const response=await get(file.url);
      const declared=Number(response.headers.get("content-length")||0);
      if(declared>25000000) throw new Error("Compressed file too large");
      const chunks=[];let bytes=0;
      for await(const part of response.body){bytes+=part.length;if(bytes>25000000)throw new Error("Compressed file too large");chunks.push(part);}
      const xml=gunzipSync(Buffer.concat(chunks),{maxOutputLength:100000000});
      await mkdir(outDir,{recursive:true});
      const xmlPath=path.join(outDir,file.name+".xml");
      await writeFile(xmlPath,xml);
      const meta={...publicMetadata(file),branchName,xmlPath};
      await writeFile(path.join(outDir,file.name+".json"),JSON.stringify(meta));
      return meta;
    } catch(error) {
      lastError=error;
      if(attempt<2) await new Promise(r=>setTimeout(r,1000*(attempt+1)));
    }
  }
  throw new Error("Snapshot collection failed after 3 attempts: "+lastError.message);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [store,kind,outDir="/tmp/pirsum-price-import"]=process.argv.slice(2);
  collectSnapshot(store,kind,outDir).then(x=>console.log(JSON.stringify(x))).catch(e=>{console.error(e.message);process.exitCode=1;});
}
