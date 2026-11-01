import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { normalizePhoneIL } from './tzintuk.ts';
import { rows } from './tzintukRecipients.ts';
// Used only by Yemot check_api. OK keeps the native menu; Out routes to the native alert menu.
export async function checkTzintukEntry(req,params) {
 const reply=text=>new Response(text,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
 if(!secrets.get('TZINTUK_IVR_SECRET') || params.token!==secrets.get('TZINTUK_IVR_SECRET'))return reply('OK');
 const caller=normalizePhoneIL(params.ApiPhone||params.ApiCallerId);
 if(!/^0(?:5\d{8}|[23489]\d{7})$/.test(caller))return reply('OK');
 const query=async()=>{
  const service=createClientFromRequest(req).asServiceRole;
  const own=rows(await service.entities.TzintukSettings.filter({phone:{$in:[caller,'972'+caller.slice(1)]},phone_verified:true,list_membership_verified:true,service_enabled:true},{limit:20}));
  const members=rows(await service.entities.TzintukRecipient.filter({phone:caller,status:'active',phone_verified:true,membership_verified:true},{limit:20}));
  const parents=members.length?rows(await service.entities.TzintukSettings.filter({user_id:{$in:members.map(x=>x.user_id)},service_enabled:true},{limit:20})):[];
  const ids=[...new Set([...own,...parents].map(x=>x.user_id))];
  if(!ids.length)return 'OK';
  const now=new Date().toISOString();
  const candidates=rows(await service.entities.TzintukReminder.filter({user_id:{$in:ids},event_start:{$gt:now},status:{$in:['pending','claimed','sent']},
    $or:[{send_at:{$lte:now}},{status:'sent'}]},{limit:300,sort:'event_start'}));
  return candidates.some(r=>{
   if(r.owner_selected !== false && own.some(x=>x.user_id===r.user_id) && (!r.recipient_phone || normalizePhoneIL(r.recipient_phone)===caller))return true;
   return normalizePhoneIL(r.recipient_phone)===caller && members.some(x=>x.user_id===r.user_id && x.calendar_id===r.calendar_id) && parents.some(x=>x.user_id===r.user_id);
  })?'Out':'OK';
 };
 let timer;
 try{return reply(await Promise.race([query(),new Promise(resolve=>{timer=setTimeout(()=>resolve('OK'),2500)})]));}
 catch{console.warn('[IVR entry] Lookup unavailable; native menu retained');return reply('OK');}
 finally{clearTimeout(timer);}
}
