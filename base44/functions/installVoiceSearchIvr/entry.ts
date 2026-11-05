import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {secrets} from 'base44:runtime';
import {yemotApiCall} from '../../shared/tzintukTasks.ts';
export default async function(req){
 const client=createClientFromRequest(req);
 const user=await client.auth.me().catch(()=>null);
 if(user?.role!=='admin')return Response.json({error:'Forbidden'},{status:403});
 const body=await req.json().catch(()=>({}));
 const endpoint='https://pirsum-hamonim.com/api/functions/voiceSearchIvr';
 const old=await yemotApiCall('GetTextFile',{what:'ivr2:/1/ext.ini'});
 if(!old.ok)return Response.json({error:'Could not read extension 1'},{status:502});
 const parse=text=>Object.fromEntries(String(text||'').split(String.fromCharCode(10)).map(x=>x.trim()).filter(x=>x.includes('=')&&!x.startsWith(';')).map(x=>{const i=x.indexOf('=');return[x.slice(0,i).trim(),x.slice(i+1).trim()]}));
 const existing=parse(old.data?.contents);
 if(body.action==='inspect'||body.action==='verify')return Response.json({ok:true,type:existing.type||null,installed:existing.type==='api'&&existing.api_link===endpoint,endpoint_matched:existing.api_link===endpoint,title:existing.title||null,read_only:true});
 if(body.action!=='install')return Response.json({error:'Invalid action'},{status:400});
 if(existing.type==='api'&&existing.api_link===endpoint)return Response.json({ok:true,installed:true,unchanged:true});
 const secret=secrets.get('VOICE_SEARCH_IVR_SECRET');
 if(!secret)return Response.json({error:'Missing IVR key'},{status:500});
 const backupPath='ivr2:/voice-search-previous-extension1-20261105.ini';
 const backup=await yemotApiCall('UploadTextFile',{what:backupPath,contents:String(old.data?.contents||'')});
 if(!backup.ok)return Response.json({error:'Cannot back up original extension'},{status:502});
 const result=await yemotApiCall('UpdateExtension',{path:'ivr2:/1',type:'api',
  title:'חיפוש עסקים חכם בקול',api_link:endpoint,api_url_post:'yes',
  api_add_0:'token='+secret,api_log:'no'});
 if(!result.ok)return Response.json({error:'Could not configure extension'},{status:502});
 const verify=await yemotApiCall('GetTextFile',{what:'ivr2:/1/ext.ini'});
 const config=parse(verify.data?.contents);
 const verified=verify.ok&&config.type==='api'&&config.api_link===endpoint;
 return Response.json({ok:true,submitted:true,verified,pending:!verified,installed:verified,backup:backupPath,check_after_seconds:verified?0:180,message:verified?'השלוחה אומתה':'הבקשה התקבלה בימות המשיח, ממתינים לעדכון הגדרות השלוחה'});
}