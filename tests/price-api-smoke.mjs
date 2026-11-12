import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { priceRpc } from "../src/components/pricecomparison/priceApi.js";
const call=(body)=>priceRpc("price_catalog",body,AbortSignal.timeout(15000));
const started=performance.now();
const [a,b,search,absent,coverage]=await Promise.all([
 call({p_mode:"promotions",p_limit:20,p_offset:0}),
 call({p_mode:"promotions",p_limit:20,p_offset:20}),
 call({p_query:"חלב",p_mode:"search",p_limit:3}),
 call({p_query:"חלב",p_mode:"search",p_branch:"999999999"}),
 priceRpc("price_coverage",{},AbortSignal.timeout(15000))
]);
const key=p=>[p.chain_id,p.item_type,p.barcode].join(":");
assert.equal(a.results.length,20);assert.equal(b.results.length,20);
assert.equal(new Set([...a.results,...b.results].map(key)).size,40);
assert.equal(search.results.length,3);assert.equal(absent.results.length,0);
assert.ok(coverage.branches.length>=1);
for(const product of [...a.results,...b.results,...search.results]){
 assert.ok(product.prices.length);
 assert.equal(new Set(product.prices.map(p=>p.sub_chain_id+":"+p.branch_id)).size,product.prices.length);
 for(const offer of product.offers){
  assert.ok(new Date(offer.ends_at)>new Date());
  assert.ok(offer.branches.length);
  for(const group of offer.groups)
   for(const item of group.matching_items){
    assert.equal(item.ItemCode,product.barcode);
    assert.equal(item.ItemType,product.item_type);
   }
 }
}
console.log(JSON.stringify({status:"passed",checked_products:43,distinct_pages:40,coverage:coverage.branches.length,parallel_http_ms:Math.round(performance.now()-started)}));
