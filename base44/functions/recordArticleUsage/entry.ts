import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';

// רישום שימוש בתוכן (צפייה, מעבר לעסק, לחיצה על טלפון/וואטסאפ/שיתוף).
// צפייה של בעל העסק אינה נספרת, וספירת הצפיות נדחפת רק מכאן (service role) — לא מהדפדפן.

async function isArticleOwner(api, req, article, fingerprint){
 const business = article.business_id
  ? await api.asServiceRole.entities.Business.get(article.business_id).catch(() => null)
  : null;
 let email = null;
 try{
  const user = await api.auth.me();
  if(user){
   email = user.email;
   if(article.owner_email === email || article.created_by_id === user.id) return true;
  }
 }catch(_){ /* גולש לא מחובר */ }
 if(business){
  if(email && (business.owner_email === email || business.created_by === email)) return true;
  if(fingerprint && (business.owner_fingerprints || []).includes(fingerprint)) return true;
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null;
  if(ip && (business.owner_ips || []).includes(ip)) return true;
 }
 return false;
}

export default async function(req){
 try{
  const {articleId,kind,visitorKey,fingerprint} = await req.json().catch(()=>({}));
  if(typeof articleId!=='string'||!['view','business','phone','contact','share'].includes(kind)||!/^[a-f0-9-]{36}$/i.test(visitorKey||''))return Response.json({ok:false},{status:400});
  if(/bot|crawler|spider|headless/i.test(req.headers.get('user-agent')||''))return Response.json({ok:true,skipped:true});
  const api = createClientFromRequest(req);
  const db = api.asServiceRole.entities;
  const article = await db.BusinessArticle.get(articleId).catch((e)=>(e.status===404?null:Promise.reject(e)));
  if(!article||article.status!=='published')return Response.json({ok:false},{status:404});
  if(kind==='view' && await isArticleOwner(api, req, article, fingerprint))return Response.json({ok:true,skipped:true});
  const day = new Date().toISOString().slice(0,10);
  const key = {article_id:articleId,kind,day,visitor_key:visitorKey};
  if(await db.ArticleUsageEvent.count(key))return Response.json({ok:true,skipped:true});
  await db.ArticleUsageEvent.create(key);
  if(kind==='view')await db.BusinessArticle.update(articleId,{view_count:(article.view_count||0)+1}).catch(()=>{});
  return Response.json({ok:true});
 }catch(e){
  return Response.json({ok:false},{status:500});
 }
}