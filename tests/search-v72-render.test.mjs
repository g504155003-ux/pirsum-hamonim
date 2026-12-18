import {build} from 'esbuild'
import {createRequire} from 'node:module'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {StaticRouter} from 'react-router-dom/server.js'

const require=createRequire(import.meta.url)
const {QueryClient,QueryClientProvider}=require("@tanstack/react-query")
const bundle=await build({
 stdin:{contents:"export {default as Row} from './src/components/service-finder/BusinessResultsRow.jsx'; export {findBusinesses,completeSearch,searchKey} from './src/components/service-finder/findBusinesses.js';",resolveDir:process.cwd()},
 write:false,platform:'node',format:'cjs',bundle:true,external:['react','react-dom','react-router-dom','@tanstack/react-query'],alias:{'@':process.cwd()+'/src'},
 plugins:[{name:'mock',setup(ctx){
  ctx.onResolve({filter:/^@\/(api\/base44Client|lib\/publicRecommendations|lib\/topicCovers|components\/PromoModal|components\/business\/businessSlug|components\/ui\/button)$/},args=>({path:args.path,namespace:'mock'}))
  ctx.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:"export const base44={functions:{invoke:(...x)=>globalThis.__invoke(...x)}};export const getPublicRecommendations=async()=>[];export const coverOf=()=>null;export const createBusinessUrl=id=>'/Business/'+id;export const Button='button';export default ()=>null"}))
 }}]})
const out={}
new Function('module','require',bundle.outputFiles[0].text)(out,require)
const {Row,findBusinesses,completeSearch,searchKey}=out.exports
test('render retains order, promotion, six results, reason and qualification',()=>{
 const q=new QueryClient(),ids=['1','2','3','4','5','6','7']
 q.setQueryData(['service-finder-businesses',...ids],ids.map(id=>({id,name:'vendor'+id,has_recommendation:id==='2'})))
 const html=renderToStaticMarkup(React.createElement(QueryClientProvider,{client:q},React.createElement(StaticRouter,{location:'/'},React.createElement(Row,{ids,matches:{1:{reason:'מחיצות',unverified:['מחיר']}}}))))
 assert.ok(html.includes('vendor1')&&html.indexOf('vendor1')<html.indexOf('vendor2'))
 assert.ok(html.includes('vendor6')&&!html.includes('vendor7'))
 assert.ok(html.includes('מחיצות')&&html.includes('מחיר'))
 assert.ok(html.includes('המלצה')||html.includes('המלצות'))
 q.clear()
})
test('single client deduplicates, handles recovery and fails closed on rate limits',async()=>{
 const invoke=[]
 globalThis.__invoke=async fn=>{invoke.push(fn);if(fn==='smartSearchV8')throw Error();return {data:{search_version:73,results:[{id:'b'},{id:'a'},{id:'b'}]}}}
 const result=await findBusinesses('צלם')
 assert.deepEqual(result.ids,['b','a'])
 assert.equal(result.partial,false)
 assert.deepEqual(invoke,['smartSearchV8','smartSearchV73'])
 globalThis.__invoke=async()=>{throw Object.assign(Error('quota'),{status:429})}
 await assert.rejects(findBusinesses('צלם'),/quota/)
})

test('both banners and chat share one extension, retain order and isolate later requests',async()=>{
 const client=new QueryClient()
 let calls=0
 globalThis.__invoke=async (_,body)=>{
    calls++
    return {data:{search_version:8,can_expand:!body.phase,results:body.phase?[{id:'b'},{id:'a'},{id:'a'}]:[{id:'b',match_reason:'צילום'}]}}
 }
 const term='צילום', initial=await findBusinesses(term)
 assert.equal(initial.pending,true)
 assert.deepEqual(initial.ids,['b'])
 client.setQueryData(searchKey(term),initial)
 const [one,two]=await Promise.all([completeSearch(client,term,initial),completeSearch(client,term,initial)])
 assert.equal(calls,2)
 assert.deepEqual(one,two)
 assert.equal(one.matches.b.reason,'צילום')
 assert.deepEqual(client.getQueryData(searchKey(term)).ids,['b','a'])
 const newer=await findBusinesses(term)
 client.setQueryData(searchKey(term),newer)
 await completeSearch(client,term,initial)
 assert.equal(client.getQueryData(searchKey(term)).requestKey,newer.requestKey)
 globalThis.__invoke=async()=>{throw Error('offline')}
 const partial=await completeSearch(client,term,newer)
 assert.equal(partial.partial,true)
 assert.equal(partial.pending,false)
 assert.deepEqual(partial.ids,['b'])
 client.clear()
})
test('waits on empty first pass and skips extension for clarification',async()=>{
 globalThis.__invoke=async (_,body)=>({data:{search_version:8,can_expand:true,results:body.phase?[{id:'c'}]:[]}})
 assert.deepEqual((await findBusinesses('מקום')).ids,['c'])
 globalThis.__invoke=async()=>({data:{search_version:8,clarification:'איזה שירות?',results:[]}})
 assert.equal((await findBusinesses('אירוע')).clarification,'איזה שירות?')
})

test('recovery keeps supplement on the same engine',async()=>{
 const calls=[],client=new QueryClient()
 globalThis.__invoke=async (fn,body)=>{
  calls.push(fn)
  if(fn==='smartSearchV8')throw Error('unavailable')
  return {data:{search_version:73,results:[{id:body.phase?'two':'one'}],can_expand:!body.phase}}
 }
 const initial=await findBusinesses('בקשה')
 const all=await completeSearch(client,'בקשה',initial)
 assert.deepEqual(all.ids,['one','two'])
 assert.deepEqual(calls,['smartSearchV8','smartSearchV73','smartSearchV73'])
 client.clear()
})
