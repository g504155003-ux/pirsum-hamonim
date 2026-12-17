import {base44} from '@/api/base44Client'

// One shared endpoint and one explicit recovery path across the new homepage.
export async function findBusinesses(query){
  const term=query.trim()
  if(!term||term.length>500)throw Error('יש לקצר את הבקשה ל־500 תווים')
  let data
  try{
    const res=await base44.functions.invoke('smartSearchV72',{query:term})
    data=res.data
    if(data?.search_version!==72||!Array.isArray(data.results))throw Error('Invalid search response')
  }catch(error){
    if(error?.status===429 || error?.status===400)throw error
    const res=await base44.functions.invoke('smartSearchV6',{query:term})
    if(!Array.isArray(res?.data?.results))throw error
    data={results:res.data.results.map(b=>({id:b.id,unverified:['התאמה לתנאים שביקשתם']})),partial:true}
  }
  const ids=[],matches={}
  for(const b of data.results){
    if(typeof b?.id!=='string'||!b.id||ids.includes(b.id))continue
    ids.push(b.id)
    matches[b.id]={reason:b.match_reason||'',unverified:Array.isArray(b.unverified)?b.unverified:[]}
    if(ids.length===20)break
  }
  if(!ids.length&&data.partial)throw Error('החיפוש לא הושלם')
  return {ids,matches,partial:!!data.partial,clarification:data.clarification||''}
}
