import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54'
import {eligibleCatalog} from '../../shared/searchCatalog.ts'
import {search} from './engine.js'

export default async function(req){
 if(req.method!=='POST')return Response.json({error:'POST required'},{status:405})
 const body=await req.json().catch(()=>null)
 const query=typeof body?.query==='string'?body.query.trim():''
 const more=body?.phase==='more'
 if(!query||query.length>500||more&&(!Array.isArray(body.seen)||body.seen.length>20||body.seen.some(x=>typeof x!=='string'||x.length>60)))return Response.json({error:'invalid input'},{status:400})
 try{
   const api=createClientFromRequest(req).asServiceRole
   const rows=await eligibleCatalog(api)
   const expand=async(focus:string,related:string[])=>{
     const alt=related.length?related.slice(0,5).join(' '):'איזה ספק נותן מענה לבקשה'
     const term=(body.seen.length||focus!==query||focus.length+alt.length>345?focus:alt+' — '+focus).slice(0,350)
     const result=await api.functions.invoke('smartSearchV6',{query:term})
     if(!Array.isArray(result?.data?.results))throw Error('incomplete')
     return result.data.results.map(b=>b.id)
   }
   const data=await search(rows,query,opts=>api.integrations.Core.InvokeLLM(opts),expand,{more,seen:body.seen})
   return Response.json(data)
 }catch{return Response.json({error:'search unavailable'},{status:503})}
}