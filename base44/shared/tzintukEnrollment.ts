import { rows } from './tzintukRecipients.ts';
export async function codeHash(code) {
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(code)));
 return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export async function enrollCaller(service,caller,params,read,reply) {
 const pending=rows(await service.entities.TzintukSettings.filter({phone:caller,registration_expires_at:{$gt:new Date().toISOString()}},{limit:20}))
   .filter(x=>x.registration_code_hash && !x.phone_verified && (x.registration_attempts||0)<5);
 if(!pending.length) return null;
 const rounds=Object.keys(params).map(k=>k.match(/^IvrReg(\d+)$/)).filter(Boolean).map(x=>Number(x[1]));
 const round=rounds.length?Math.max(...rounds):0;
 const ask=prefix=>reply(params,[read('IvrReg'+(round+1),prefix+'הקש את קוד האימות בן שמונה הספרות המופיע באתר ובסיום הקש סולמית','',8,'')]);
 if(!round)return ask('');
 const value=String(params['IvrReg'+round]||'');
 const hash=await codeHash(value);
 const match=pending.find(x=>x.registration_code_hash===hash);
 if(!match || !/^\d{8}$/.test(value)){
  for(const row of pending)await service.entities.TzintukSettings.update(row.id,{registration_attempts:(row.registration_attempts||0)+1});
  return ask('הקוד שגוי או פג תוקף ');
 }
 // Only a caller who possesses the account-specific website code may verify this account.
 await service.entities.TzintukSettings.update(match.id,{phone_verified:true,registration_code_hash:null,registration_expires_at:null,registration_attempts:0});
 return {owner:{...match,phone_verified:true}};
}
