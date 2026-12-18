// Run explicitly with BASE44_APP_ID. Each non-name query can use paid AI credits.
// node tools/compare-search.mjs 8 200 10  (paired evaluation begins at offset 200)
import {createClient} from '@base44/sdk'
import {readFileSync} from 'node:fs'
const [version,start='0',count='1']=process.argv.slice(2)
const names={'8':'smartSearchV8','5':'agentBusinessSearch','6':'smartSearchV6','73':'smartSearchV73','7':'smartSearchV7','72':'smartSearchV72'}
if(!['5','6','7','72','73','8'].includes(version)||!process.env.BASE44_APP_ID||![start,count].every(x=>/^\d+$/.test(x))||+count>200) throw Error('Expected BASE44_APP_ID and version 5/6/7/72/73/8, offset and count <=200')
const client=createClient({appId:process.env.BASE44_APP_ID,requiresAuth:false})
const queries=['7-cases','7-extra','72-new','73-new','8-pairs'].flatMap(file=>JSON.parse(readFileSync(new URL('../tests/search-v'+file+'.json',import.meta.url),'utf8')))
for(const [query,targets,group] of queries.slice(+start,+start + +count)){
 const at=Date.now()
 try{
   const {data}=await client.functions.invoke(names[version],{query})
   if(!Array.isArray(data?.results))throw Error('Missing results')
   const ids=data.results.map(x=>x.id)
   const first=Date.now()-at,primary=ids.length
   if(['8','73'].includes(version)&&data.can_expand){
     const {data:more}=await client.functions.invoke(names[version],{query,phase:'more',seen:ids})
     for(const b of more.results)if(!ids.includes(b.id)&&ids.length<20)ids.push(b.id)
     data.partial ||= more.partial
   }
   const rank=ids.findIndex(x=>targets.includes(x))+1
   console.log(JSON.stringify({version,query,group,first,primary,rank,hit:!data.partial && (targets.length?rank>0&&rank<=6:!ids.length),ids,mode:data.mode,partial:data.partial,elapsed:Date.now()-at}))
 }catch(e){
   console.error(JSON.stringify({version,query,group,error:e.status||'request failed'}))
   process.exitCode=1
   if(e.status===429)break
 }
 await new Promise(resolve=>setTimeout(resolve,1250))
}
