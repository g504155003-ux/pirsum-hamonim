import test from "node:test";
import assert from "node:assert/strict";
import { groupPricesBySubChain as group } from "../src/components/pricecomparison/groupPrices.js";
const row = (branch_id, price, promos = []) => ({branch_id, price, promos, sub_chain:"דיל", branch_name:branch_id, city:"בני ברק"});
test("different prices in one subchain stay distinct", () => {
  assert.deepEqual(group([row("a",67.9),row("b",50.7),row("c",57.5),row("d",59.9)]).map(g=>g.price),[50.7,57.5,59.9,67.9]);
});
test("same price and conditions consolidate branches without mutation", () => {
  const input = [row("b",10,[{description:"2 ב-20",min_qty:2,promo_id:"x_b"}]),row("a",10,[{description:"2 ב-20",min_qty:2,promo_id:"x_a"}])];
  const before=JSON.stringify(input); const out=group(input);
  assert.equal(out.length,1); assert.equal(out[0].branches.length,2);
  assert.equal(out[0].branches[0].name,"a"); assert.equal(JSON.stringify(input),before);
});
test("same description with different conditions must not merge", () => {
  assert.equal(group([row("a",10,[{description:"מבצע",min_qty:2}]),row("b",10,[{description:"מבצע",min_qty:3}]),row("c",10,[])]).length,3);
});
test("different chains and unit prices remain separate", () => {
  assert.equal(group([{...row("a",10),chain_id:"x"},{...row("a",10),chain_id:"y"},{...row("b",10),chain_id:"y",unit_price:1}]).length,3);
});
test("invalid prices are not presented as a bargain; duplicate branch is counted once", () => {
  assert.equal(group([row("a",0),row("b",NaN),row("c",null)]).length,0);
  assert.equal(group([row("a",5),row("a",5)])[0].branches.length,1);
});
