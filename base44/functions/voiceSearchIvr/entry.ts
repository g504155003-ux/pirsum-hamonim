import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { sanitizeYemotText } from '../../shared/tzintuk.ts';
const send=s=>new Response(s,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
const t=s=>'t-'+sanitizeYemotText(s);
const ask=(n,s)=>send('read='+t(s)+'=Vr'+n+',,record,/1,,no,no,,1,45');
const options=(n,s)=>send('read='+t(s)+'=Vm'+n+',no,1,1,7,NO,yes,no,,012345');
export default async function(req){
 const p=Object.fromEntries(new URL(req.url).searchParams);
 if(req.method==='POST')Object.assign(p,Object.fromEntries(new URLSearchParams(await req.text())));
 if(p.token!==secrets.get('TZINTUK_IVR_SECRET'))return send('id_list_message='+t('השירות אינו זמין'));
 if(!p.Vr1&&!p.Vm1)return ask(1,'ברוכים הבאים לחיפוש עסקים של פרסום המונים. אמרו מה אתם מחפשים. בסיום הבקשה נא להקיש על סולמית');
 return send('id_list_message='+t('החיפוש אינו זמין כעת'));
}
