import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {publishArticle,notifyArticle} from '../../shared/articlePublication.ts';
export default async function(req){
 try{
 const {scheduleId}=await req.json().catch(()=>({}));
 if(typeof scheduleId!=='string')return Response.json({error:'Forbidden'},{status:403});
 const api=createClientFromRequest(req);const caller=await api.auth.me().catch(()=>null);if(!caller||caller.role!=='admin')return Response.json({error:'Forbidden'},{status:403});const db=api.asServiceRole.entities;
 const job=await db.ArticlePublicationSchedule.get(scheduleId).catch(()=>null);
 if(!job)return Response.json({error:'Forbidden'},{status:403});
 if(job.status!=='waiting')return Response.json({ok:true,skipped:true});
 if(Date.parse(job.publish_at)>Date.now())return Response.json({error:'Not due'},{status:409});
 const article=await db.BusinessArticle.get(job.article_id).catch(()=>null);
 if(!article||article.status!=='scheduled'||article.scheduled_at!==job.publish_at){await db.ArticlePublicationSchedule.update(job.id,{status:'cancelled'});return Response.json({ok:true,skipped:true});}
 await publishArticle(api,article);
 await db.ArticlePublicationSchedule.update(job.id,{status:'done'});
 await notifyArticle(api,article,'approved');
 return Response.json({ok:true});
 }catch(e){console.error('scheduled article',e?.message);return Response.json({error:'Publication failed'},{status:500});}
}
