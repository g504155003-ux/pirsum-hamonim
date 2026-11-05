import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { yemotApiCall } from '../../shared/tzintukTasks.ts';

const AUDIO_URL = 'https://pirsum-hamonim.com/ivr/business-search-wait.wav';
const HOLD_FOLDER = 'ivr2:/voice-search-hold-20261106';
const HOLD_NAME = 'PirsumBusinessSearchWait2026';
const INTRO = 'לחיפוש חכם של עסקים ונותני שירות המפורסמים בפרסום המונים הקישו 1';
function ini(value) {
  return Object.fromEntries(String(value || '').split(/\r?\n/).map(s=>s.trim()).filter(s=>s.includes('=')&&!s.startsWith(';')).map(line=>{const i=line.indexOf('=');return [line.slice(0,i).trim(),line.slice(i+1).trim()]}));
}
function addMenuText(previous) {
  const original=String(previous||'').trim();
  if(original.includes('לחיפוש חכם של עסקים ונותני שירות')) return original;
  const greeting='ברוכים הבאים לפרסום המונים';
  return original.includes(greeting) ? original.replace(greeting,greeting+'. '+INTRO+'. ') :
    original ? INTRO+'. '+original : greeting+'. '+INTRO+'. לשמיעת התראות היומן הקישו 3. להרשמה ולניהול צינתוקים הקישו 7';
}
async function uploadAudio() {
  const key=secrets.get('YEMOT_API_KEY');
  if(!key)throw Error('Provider credentials missing');
  const audio=await fetch(AUDIO_URL,{signal:AbortSignal.timeout(16000)});
  if(!audio.ok)throw Error('Wait audio not available on public site');
  const buffer=await audio.arrayBuffer();
  if(buffer.byteLength<10000||buffer.byteLength>2000000)throw Error('Unexpected wait audio size');
  const signature=new TextDecoder().decode(new Uint8Array(buffer.slice(0,4)));
  if(signature!=='RIFF')throw Error('Published audio is not a WAV file');
  const data=new FormData();
  data.set('path',HOLD_FOLDER+'/000.wav');
  data.set('convertAudio','0');
  data.set('file',new File([buffer],'000.wav',{type:'audio/wav'}));
  const response=await fetch('https://www.call2all.co.il/ym/api/UploadFile',{method:'POST',
    headers:{Authorization:key},body:data,signal:AbortSignal.timeout(25000)});
  let value={};
  try{value=await response.json()}catch{}
  if(!response.ok||value.responseStatus!=='OK')throw Error('Yemot audio upload failed');
  return {bytes:buffer.byteLength};
}
export default async function(req){
 try{
  const client=createClientFromRequest(req);
  const user=await client.auth.me().catch(()=>null);
  const temporaryKey=secrets.get('VOICE_HOLD_TEMP_SETUP_KEY');
  const authorizedSetup=!!temporaryKey&&req.headers.get('x-voice-hold-setup')===temporaryKey;
  if(user?.role!=='admin'&&!authorizedSetup)return Response.json({error:'Forbidden'},{status:403});
  const {action='inspect'}=await req.json().catch(()=>({}));
  if(!['inspect','apply'].includes(action))return Response.json({error:'Unknown action'},{status:400});
  const paths=['/1','/','/8','/9'];
  const state={};
  for(const path of paths){
    const r=await yemotApiCall('GetTextFile',{what:'ivr2:'+path.replace(/\/$/,'')+'/ext.ini'});
    if(!r.ok) return Response.json({error:'Cannot inspect '+path,provider_error:r.error},{status:502});
    state[path]={raw:String(r.data?.contents||''),config:ini(r.data?.contents)};
  }
  const current=state['/1'].config;
  if(action==='inspect')return Response.json({
    ok:true,extension_type:current.type||null,
    wait_enabled:current.api_wait_answer_music_on_hold==='yes',
    has_custom_wait:!!current.api_wait_answer_music_on_hold_different,
    intro_present:state['/'].config.menu_voice?.includes(INTRO)||false,
    messages_preserved:true
  });
  if(current.type!=='api')return Response.json({error:'Extension 1 must remain an API module'},{status:409});
  if(state['/'].config.type!=='menu')return Response.json({error:'Root menu type changed'},{status:409});
  const backupName='ivr2:/voice-search-hold-backup-20261106';
  for(const path of paths){
    const label=path==='/'?'root':path.slice(1);
    const safe=state[path].raw.split(/\r?\n/).filter(x=>!/^\s*api_add_\d+\s*=/.test(x)&&!/(password|secret|authorization|api_key|token=)/i.test(x)).join('\n');
    const backup=await yemotApiCall('UploadTextFile',{what:backupName+'-'+label+'.ini',contents:safe});
    if(!backup.ok)return Response.json({error:'Backup failed for '+path},{status:502});
  }
  let musicCode=current.api_wait_answer_music_on_hold==='yes' ?
    String(current.api_wait_answer_music_on_hold_different||'') : '';
  if(!musicCode){
    await uploadAudio();
    const music=await yemotApiCall('CreateMusicOnHolds',{folderPath:HOLD_FOLDER,name:HOLD_NAME});
    if(!music.ok)return Response.json({error:'Could not register hold audio',details:music.error},{status:502});
    musicCode=String(music.data?.status||music.data?.data||'');
    if(!/^[a-zA-Z0-9_-]{1,100}$/.test(musicCode))return Response.json({error:'Invalid music identifier'},{status:502});
    const applied=await yemotApiCall('UpdateExtension',{
      path:'ivr2:/1',type:'api',api_wait_answer_music_on_hold:'yes',
      api_wait_answer_music_on_hold_different:musicCode
    });
    if(!applied.ok)return Response.json({error:'Failed setting wait audio',details:applied.error},{status:502});
  }
  const menus=[];
  for(const path of ['/','/8','/9']){
    const old=state[path].config;
    if(old.type!=='menu')continue;
    const nextText=addMenuText(old.menu_voice);
    if(nextText===old.menu_voice)continue;
    const update=await yemotApiCall('UpdateExtension',{path:'ivr2:'+path,type:'menu',menu_voice:nextText,say_menu_voice:'yes'});
    menus.push({path,ok:update.ok});
    if(!update.ok)return Response.json({error:'Menu prompt update failed for '+path,wait_submitted:true,details:update.error},{status:502});
  }
  const probe=await yemotApiCall('GetTextFile',{what:'ivr2:/1/ext.ini'});
  const parsed=ini(probe.data?.contents);
  const installed=probe.ok&&parsed.api_wait_answer_music_on_hold==='yes'&&parsed.api_wait_answer_music_on_hold_different===musicCode;
  return Response.json({ok:true,submitted:true,verified:installed,pending:!installed,menus_updated:menus.length,music_configured:true,check_again_seconds:180});
 }catch(e){
  console.error('Voice wait setup error',String(e?.message||e).slice(0,200));
  return Response.json({error:String(e?.message||e).slice(0,150)},{status:500});
 }
}
