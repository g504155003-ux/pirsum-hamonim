import test from "node:test";
import assert from "node:assert/strict";
import { allowedClaims } from "../supabase/functions/price-import-gateway/policy.mjs";
const valid = {
 repository_id:"1450666990",repository_owner_id:"354216622",
 repository:"g504155003-ux/pirsum-hamonim",ref:"refs/heads/main",event_name:"push",
 workflow_ref:"g504155003-ux/pirsum-hamonim/.github/workflows/price-sync.yml@refs/heads/main",
 sub:"repo:g504155003-ux/pirsum-hamonim:ref:refs/heads/main"
};
test("only exact repository, branch and workflow claims are accepted",()=>{
 assert.equal(allowedClaims(valid),true);
 for(const field of Object.keys(valid)) assert.equal(allowedClaims({...valid,[field]:"untrusted"}),false,field);
 assert.equal(allowedClaims({...valid,event_name:"pull_request"}),false);
 assert.equal(allowedClaims({}),false);
});
test("immutable repository subject is supported with the same pinned IDs",()=>{
 assert.equal(allowedClaims({...valid,sub:"repo:g504155003-ux@354216622/pirsum-hamonim@1450666990:ref:refs/heads/main"}),true);
});
