import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
export default async function(req){
 try{
 const {articleId,kind,visitorKey}=await req.json().catch(()=>({}));
 if(typeof articleId!=='string'||!['view','business','phone','contact','share'].includes(kind)||!/^[a-f0-9-]{36}$/i.test(visitorKey||''))return Response.json({ok:false},{status:400});
 if(/bot|crawler|spider|headless/i.test(req.headers.get('user-agent')||''))return Response.json({ok:true,skipped:true});
 const api=createClientFromRequest(req);const db=api.asServiceRole.entities;
 const article=await db.BusinessArticle.get(articleId).catch(()=>null);if(!article||article.status!=='published')return Response.json({ok:false},{status:404});
 const day=new Date().toISOString().slice(0,10);
 const key={article_id:articleId,kind,day,visitor_key:visitorKey};
 if(await db.ArticleUsageEvent.count(key))return Response.json({ok:true,skipped:true});
 await db.ArticleUsageEvent.create(key);return Response.json({ok:true});
 }catch(e){return Response.json({ok:false},{status:500});}
}
