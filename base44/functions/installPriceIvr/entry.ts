import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {secrets} from 'base44:runtime';
import {yemotApiCall} from '../../shared/tzintukTasks.ts';

const endpoint='https://pirsum-hamonim.com/api/functions/priceSearchIvr';
const intro='להשוואת מחירי מזון הקישו 2';
const menus=['/','/8','/9'];
const slots=['/2','/8/2','/9/2'];
function ini(raw) {
  const fields={};
  for(const line of String(raw).split(/\r?\n/)){
    const match=line.match(/^\s*([^=;\s]+)\s*=(.*)$/);
    if(match) fields[match[1]]=match[2].trim();
  }
  return fields;
}
async function readText(what){
  const r=await yemotApiCall('GetTextFile',{what});
  if(r.ok && typeof r.data?.contents==='string') return r.data.contents;
  if(!r.inconclusive && /not exist|not found|לא קיים/i.test(r.error||'')) return null;
  throw Error('קריאת הגדרות הקו נכשלה: '+what);
}
async function read(path){
  const text=await readText('ivr2:'+path.replace(/\/$/,'')+'/ext.ini');
  return text===null?null:ini(text);
}
async function routeReport(states){
  const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Jerusalem'});
  const month=day.slice(0,7);
  let raw;
  for(const suffix of ['','-00']){
    try {raw=await readText('ivr2:/Log/LogFolderEnterExit-'+month+suffix+'.ymgr');}catch{}
    if(raw) break;
  }
  const entries=[];
  for(const line of (raw||'').split(/\r?\n/).slice(-500)){
    const fields=Object.fromEntries(line.split('%').map(field=>{
      const i=field.indexOf('#');return [field.slice(0,i),field.slice(i+1).trim()];
    }));
    if(!/^\d\d:\d\d(:\d\d)?$/.test(fields.EnterTime||''))continue;
    if(!Object.hasOwn(fields,'Folder')||! /^(?:\/?(?:[0-9]{1,2}\/){0,2}[0-9]{0,2}\/?)$/.test(fields.Folder))continue;
    if(!/^\d{4}[-/]\d{2}[-/]\d{2}$|^\d{2}[-/]\d{2}[-/]\d{4}$/.test(fields.EnterDate||''))continue;
    entries.push(fields.EnterDate+' '+fields.EnterTime+' '+(fields.Folder||'/'));
  }
  const c=states['/2']||{};
  const route=slots.map(p=>p+' '+(owned(p,states[p])?'תקין':'דורש בדיקה')).join(', ');
  const gates=['check_api','white_list','black_list','enter_id'].filter(k=>c[k]==='yes');
  const text=route+'. בדיקות כניסה פעילות בשלוחה 2: '+(gates.join(', ')||'לא נמצאו בהגדרה המקומית')+
    '. רישומי כניסה בקובץ (תאריך, שעה ושלוחה): '+(entries.slice(-16).join(' | ')||'אין רישום קריא');
  console.info('price route inspection: '+text);
  return text;
}
async function backupLegacy(){
  const source='ivr2:/2/ext.ini';
  const raw=await readText(source);
  if(ini(raw).type!=='tzintuk')throw Error('סוג שלוחה 2 השתנה לפני הגיבוי');
  const backup='ivr2:/price-ivr-before-extension-2-tzintuk.ini';
  const existing=await readText(backup);
  if(existing===null){
    const uploaded=await yemotApiCall('UploadTextFile',{what:backup,contents:raw});
    if(!uploaded.ok)throw Error('שמירת גיבוי שלוחה 2 נכשלה');
  }
  if(await readText(backup)!==raw || await readText(source)!==raw)
    throw Error('הגיבוי וההגדרה הנוכחית של שלוחה 2 אינם תואמים');
}
function owned(path,c) {
  return path==='/2'?c?.type==='api' && c.api_link===endpoint:c?.type==='go_to_folder'&&c.go_to_folder==='/2';
}
async function update(path,fields) {
  const r=await yemotApiCall('UpdateExtension',{path:'ivr2:'+path,...fields});
  if(!r.ok) throw Error('העדכון נכשל בשלוחה '+path);
  const c=await read(path);
  if(!Object.entries(fields).every(([k,v])=>c?.[k]===v)) throw Error('ממתינים לאימות העדכון בשלוחה '+path+', אפשר לבדוק שוב');
}
export default async function(req){
  const me=await createClientFromRequest(req).auth.me().catch(()=>null);
  if(me?.role!=='admin')return Response.json({error:'נדרשת כניסה כמנהל'},{status:403});
  try{
    const {action}=await req.json();
    if(!['inspect','install'].includes(action))return Response.json({error:'פעולה לא מוכרת'},{status:400});
    const states=Object.fromEntries(await Promise.all([...slots,...menus].map(async path=>[path,await read(path)])));
    const legacy=states['/2']?.type==='tzintuk';
    for(const path of slots) if(states[path]&&!owned(path,states[path])&&!(path==='/2'&&legacy))
      return Response.json({ok:false,message:'שלוחה '+path+' כבר בשימוש ('+(states[path].type||'ללא סוג')+'). ההגדרה הקיימת נשמרה'});
    for(const path of menus) if(states[path]?.type!=='menu'||!states[path]?.menu_voice)
      return Response.json({ok:false,message:'יש לבדוק ידנית את ברכת הכניסה בתפריט '+path});
    const secret=secrets.get('VOICE_SEARCH_IVR_SECRET');
    if(!secret)throw Error('חסר מפתח החיבור לקו');
    const fields={type:'api',api_link:endpoint,api_url_post:'yes',api_add_0:'token='+secret,api_log:'no'};
    const configured=Object.entries(fields).every(([k,v])=>states['/2']?.[k]===v);
    const repeat=menus.filter(p=>states[p].again==='2');
    const reserved=menus.filter(p=>['root','up'].some(k=>states[p][k]==='2'));
    if(reserved.length)return Response.json({ok:false,message:'מקש 2 משמש לחזרה לתפריט בשלוחות '+reserved.join(', ')});
    if(action==='inspect'&&repeat.length)return Response.json({ok:true,ready:false,message:'מקש 2 מוגדר להשמעה חוזרת בתפריטים '+repeat.join(', ')+'. לחצו על הפעלת שלוחת המחירים כדי לשחרר את המקש.'});
    const ready=repeat.length===0&&configured&&slots.slice(1).every(p=>owned(p,states[p]))&&menus.every(p=>states[p].menu_voice.includes(intro));
    if(action==='inspect')return Response.json({ok:true,ready,message:(ready?'ההגדרות אומתו. ':'ההגדרות אינן מלאות. ')+await routeReport(states)});
    if(ready)return Response.json({ok:true,ready,message:ready?'שלוחה 2 וההפניות אליה אומתו בקו':'אפשר להפעיל את שלוחה 2'});
    const probe=await fetch(endpoint,{method:'POST',body:new URLSearchParams({token:secret,ApiExtension:'/2'}),signal:AbortSignal.timeout(15000)});
    if(!probe.ok||!(await probe.text()).includes('=Ph1,'))throw Error('השירות המפורסם עדיין אינו מחזיר את תפריט המחירים');
    if(!configured){
      const current=await read('/2');
      if(current?.type==='tzintuk'&&legacy)await backupLegacy();
      else if(current&&!owned('/2',current))throw Error('הגדרת שלוחה 2 השתנתה');
      await update('/2',fields);
    }
    for(const p of slots.slice(1))if(!owned(p,states[p]))await update(p,{type:'go_to_folder',go_to_folder:'/2'});
    for(const p of menus){
      const c=await read(p);
      if(c?.type!=='menu'||!c.menu_voice)throw Error('יש לבדוק את תפריט '+p);
      const patch={};
      if(c.again==='2')patch.again='0';
      if(!c.menu_voice.includes(intro))Object.assign(patch,{menu_voice:c.menu_voice+'. '+intro,say_menu_voice:'yes'});
      if(Object.keys(patch).length)await update(p,{type:'menu',...patch});
    }
    console.info('Price IVR: extension 2 and menu routes verified');
    return Response.json({ok:true,ready:true,message:'שלוחה 2 הופעלה ואומתה בקו'});
  }catch(error){return Response.json({ok:false,message:String(error.message).slice(0,180)});}
}
