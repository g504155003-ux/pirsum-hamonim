// Run with Node 24: node --test tests/local-search.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {localProfile, inLocalPilot} from '../src/lib/localSearchPilot.js';

const pilot = [
  "6a21daf4903aadd029fb0b15",
  "6a1d85ee75e21d7f2ebbbc86",
  "6a3cd142195a49efeb7d263a",
  "6a16db6b9fcb7b39185664c0",
  "6a5e9f619c7ced63c70f8497",
  "6a1819f99dfe37244ccfdc47",
  "69dbb35d9a4ca517b2dd6c9a",
  "6a1371e91673e528a8c54f50",
  "6a217b26206efa84f93a1788",
  "6a21d5bb17bacc21121e065c",
  "6a1c098db4cb1249e32cac40",
  "6990fbac4768f62f1fab1783",
  "6a1d650503571a43d8002b9e",
  "6a1f3e557d7deb62ecf97d71",
  "6a1ea8b2a148baa76c98d827",
  "699359987479e9ad938e81f8",
  "6a1346353d5e2cd873b07678",
  "6a14b6062d00b03c1497f9b0",
  "6a25716e7f109ee86f9af33d",
  "6a1de6817aa642ec5b1e2b8f"
];
const control = [
  "698d14df043f020f1a36b118",
  "69ae002ad628554c87237f57",
  "69b9cef73aced55e34e7185a",
  "6995b3eef21b9172bc855077",
  "6938b961eacacd450922efe5",
  "695593174f9d32265b808cc3",
  "69b1268682cced9e558c386b",
  "698859f868dd83e3236fb215",
  "6952e35b4a9e834cbe145aae",
  "6a0cc9364f665d6ea04cd0db",
  "695a1aa8de4b950408ed8401",
  "6952ecb9bb4e9196fffaa8b1",
  "695cf43975271546a9a35ead",
  "6a16ac50c05d942fa147db14",
  "69aea57e63a9c8a9fb107f16",
  "6a175c0b37f50a00cf8e4378",
  "699dcf804bd685dfeeb90295",
  "698d91a87ff2be158150ccc4",
  "6a1717840fd3213b4321c316",
  "69dbf21c8a9079168443d31b"
];

test('December pilot and comparison group remain disjoint and editorial fields win', () => {
    assert.equal(new Set([...pilot,...control]).size,40);
    for(const id of pilot) {
        const business = {id,name:'עסק לדוגמה',locations:['איזור ירושלים','ירושלים','ירושלים']};
        const p = localProfile(business);
        assert.deepEqual(p.cities,['ירושלים']);
        assert.ok(p.title.includes(business.name));
        const custom = localProfile({...business,seo_title:'כותרת',seo_description:'תיאור'});
        assert.equal(custom.title,'כותרת');
        assert.equal(custom.description,'תיאור');
    }
    assert.ok(control.every(id=>!inLocalPilot(id)));
    assert.equal(localProfile(undefined),null);
});

test('six-character links require one unique name in a collision, including across pages', async () => {
    const src=readFileSync(new URL('../base44/functions/getBusinessByShortId/entry.ts',import.meta.url),'utf8');
    const fn=src.slice(src.indexOf('async function resolveLegacy'),src.indexOf('Deno.serve'));
    const {resolveLegacy}=await import('data:text/javascript,'+encodeURIComponent('export '+stripTypeScriptTypes(fn)));
    const a={id:'012abc77',name:'עסק א'};
    const b={id:'012abc88',name:'עסק ב'};
    const data=[a,...Array(499).fill({id:'ffffff'}),b];
    const entity={list:async(_,n,skip)=>data.slice(skip,skip+n)};
    const get=slug=>resolveLegacy(entity,'012abc',slug);
    assert.equal(await get('עסק-ב-012abc'),b.id);
    assert.equal(await get('עסק-א-012abc'),a.id);
    assert.equal(await get('012abc'),null);
    assert.equal(await get('אחר-012abc'),null);
    b.name=a.name;
    assert.equal(await get('עסק-א-012abc'),null);
    b.is_active=false;
    assert.equal(await get('עסק-א-012abc'),a.id);
});
