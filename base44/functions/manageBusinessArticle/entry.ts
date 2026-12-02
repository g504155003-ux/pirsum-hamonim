import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {snapshot,publishArticle,notifyArticle,notifyArticleReview} from '../../shared/articlePublication.ts';
const reply=(error,status=400)=>Response.json({error},{status});
const fields=['title','summary','content','content_type','category','cover_image_uri','cover_alt','author_name','tags','gallery_uris','attachments','show_phone','show_contact'];
const text=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const url=(v)=>typeof v==='string'&&/^https:\/\//i.test(v);
const clean=(f)=>({title:text(f.title,120),summary:text(f.summary,220),content:text(f.content,180000),content_type:['article','tip','guide','update'].includes(f.content_type)?f.content_type:'article',category:text(f.category,150),cover_image_uri:text(f.cover_image_uri,2000),cover_alt:text(f.cover_alt,250),author_name:text(f.author_name,100),tags:text(f.tags,300),seo_title:text(f.title,65),seo_description:text(f.summary,160),gallery_uris:Array.isArray(f.gallery_uris)?f.gallery_uris.filter(v=>typeof v==='string').slice(0,20):[],attachments:Array.isArray(f.attachments)?f.attachments.filter(v=>v&&url(v.url)).slice(0,10).map(v=>({name:text(v.name,250),url:text(v.url,2000)})):[],show_phone:f.show_phone!==false,show_contact:f.show_contact!==false});
const bodyText=(s)=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').trim();
const valid=f=>f.title.trim()&&f.summary.trim()&&f.category.trim()&&(bodyText(f.content)||/<img\s/i.test(f.content));
const categoryForBusiness=(b)=>[b?.sub_category,b?.main_category,...(Array.isArray(b?.categories)?b.categories:[])].find(v=>typeof v==='string'&&v.trim())?.trim()||'כללי';
const slug=(b)=>b.name.trim().replace(/\s+/g,'-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g,'')+'-'+b.id.slice(0,8);
const get=async(entity,id)=>id?await entity.get(id).catch(e=>e.status===404?null:Promise.reject(e)):null;
export default async function(req){
 try{
 const api=createClientFromRequest(req);const user=await api.auth.me().catch(()=>null);if(!user)return reply('נדרשת התחברות',401);
 const {action,id,form,businessId,draftKey,publishAt,reason,versionId}=await req.json().catch(()=>({}));const db=api.asServiceRole.entities;const articles=db.BusinessArticle;const drafts=db.ArticleWorkingDraft;
 const existing=await get(articles,id);
 if(id&&!existing)return reply('המאמר לא נמצא',404);
 if(existing&&existing.owner_email!==user.email&&user.role!=='admin')return reply('אין הרשאה',403);
 if(action==='history'){
   if(!existing)return reply('חסר מזהה');
   const page=await db.ArticleVersion.filter({article_id:existing.revision_of||existing.id,owner_email:existing.owner_email},{sort:'-saved_at',limit:30});
   return Response.json({items:(page.items||[]).map(v=>({id:v.id,saved_at:v.saved_at,title:JSON.parse(v.snapshot).title}))});
 }
 if(action==='restoreVersion'){
   if(!existing)return reply('חסר מזהה');
   const version=await get(db.ArticleVersion,versionId);
   if(!version||version.article_id!==(existing.revision_of||existing.id)||version.owner_email!==existing.owner_email)return reply('הגרסה אינה זמינה',404);
   return Response.json({draft:JSON.parse(version.snapshot)});
 }
 if(action==='stats'){
   if(!existing)return reply('חסר מזהה');
   const kinds=['view','business','phone','contact','share'];
   const counts=await Promise.all(kinds.map(kind=>db.ArticleUsageEvent.count({article_id:existing.id,kind})));
   return Response.json({counts:Object.fromEntries(kinds.map((k,i)=>[k,counts[i]]))});
 }
 if(['approve','schedule','reject','cancelSchedule'].includes(action)){
   if(user.role!=='admin')return reply('רק מנהל רשאי לבצע פעולה זו',403);
   if(!existing)return reply('חסר מזהה');
   if(action==='cancelSchedule'){
      if(existing.status!=='scheduled')return reply('אין תזמון פעיל');
      await articles.update(existing.id,{status:'pending',scheduled_at:null});
      return Response.json({ok:true});
   }
   if(existing.status!=='pending')return reply('המאמר אינו ממתין לאישור');
   if(action!=='reject'&&!valid(existing))return reply('המאמר אינו מוכן לאישור');
   if(action==='reject'){await articles.update(existing.id,{status:'rejected',rejection_reason:text(reason,2000)||'נדרש תיקון'});await notifyArticle(api,existing,'rejected',text(reason,2000));return Response.json({ok:true});}
   if(action==='schedule'){
     const t=Date.parse(publishAt);if(!Number.isFinite(t)||t<=Date.now()+60000||t>Date.now()+366*86400000)return reply('יש לבחור מועד עתידי בשנה הקרובה');
     const when=new Date(t).toISOString();
     await articles.update(existing.id,{status:'scheduled',scheduled_at:when});
     try{await db.ArticlePublicationSchedule.create({article_id:existing.id,publish_at:when,token:crypto.randomUUID()+crypto.randomUUID(),status:'waiting'});}
     catch(e){await articles.update(existing.id,{status:'pending',scheduled_at:null});throw e;}
     await notifyArticle(api,existing,'scheduled');return Response.json({ok:true});
   }
   const publishedId=await publishArticle(api,existing);await notifyArticle(api,existing,'approved');return Response.json({ok:true,id:publishedId});
 }
 if(action==='delete'){if(!existing)return reply('חסר מזהה');if(existing.status==='published'&&user.role!=='admin'){const revisions=await articles.filter({revision_of:existing.id},{limit:100});if(revisions.items?.length)return reply('יש למחוק קודם את הטיוטה המעודכנת',409);}await articles.delete(existing.id);return Response.json({ok:true});}
 const bid=existing?.business_id||form?.business_id||businessId;
 const b=await get(db.Business,bid);if(!b||!b.is_active||!(b.owner_email===user.email||b.created_by_id===user.id||b.created_by===user.email||user.role==='admin'))return reply('אין הרשאה לעסק פעיל זה',403);
 if(['loadDraft','autosave','clearDraft'].includes(action)){
   if(typeof draftKey!=='string'||draftKey.length>150)return reply('מזהה טיוטה לא תקין');
   const page=await drafts.filter({owner_email:user.email,draft_key:draftKey,business_id:b.id},{limit:5});const rows=page.items||[];const row=rows[0];
   if(action==='loadDraft')return Response.json({draft:row?{...JSON.parse(row.payload),category:categoryForBusiness(b)}:null,saved_at:row?.saved_at});
   if(action==='clearDraft'){for(const item of rows)await drafts.delete(item.id);return Response.json({ok:true});}
   if(!form||typeof form!=='object')return reply('חסר תוכן');
   if(typeof form.content==='string'&&form.content.length>180000)return reply('המאמר ארוך מדי');
   const payload=JSON.stringify({...clean(form),business_id:b.id,category:categoryForBusiness(b)});const record={owner_email:user.email,draft_key:draftKey,business_id:b.id,payload,saved_at:new Date().toISOString()};
   if(row)await drafts.update(row.id,record);else await drafts.create(record);
   return Response.json({ok:true,saved_at:record.saved_at});
 }
 if(existing?.status==='scheduled')return reply('יש לבטל את התזמון לפני שינוי המאמר',409);
 if(!['save','submit'].includes(action))return reply('פעולה לא תקינה');
 if(existing&&existing.status==='published'&&action==='submit'&&!form)return reply('יש לערוך גרסה חדשה');
 if(typeof form?.content==='string'&&form.content.length>180000)return reply('המאמר ארוך מדי; יש לקצר אותו לפני שמירה');
 const data={...clean(form||existing||{}),category:categoryForBusiness(b)};const pending=action==='submit';
 if(pending&&!valid(data))return reply('יש למלא כותרת, תקציר ותוכן');
 const payload={...data,business_id:b.id,business_name:b.name,business_slug:slug(b),owner_email:existing?.owner_email||user.email,reading_minutes:Math.max(1,Math.ceil(bodyText(data.content).split(/\s+/).filter(Boolean).length/200)),status:pending?'pending':'draft',rejection_reason:null,submitted_at:pending?new Date().toISOString():null,published_at:null};
 let result;
 let previousStatus = existing?.status;
 if(existing?.status==='published'){
   const page=await articles.filter({revision_of:existing.id,owner_email:existing.owner_email},{limit:10});const revision=page.items?.[0];if(revision?.status==='scheduled')return reply('יש לבטל את תזמון הגרסה לפני עריכתה',409);payload.revision_of=existing.id;
   previousStatus = revision?.status;
   result=revision?await articles.update(revision.id,payload):await articles.create(payload);
 }else if(existing)result=await articles.update(existing.id,payload);
 else result=await articles.create(payload);
 if (pending && previousStatus !== 'pending') await notifyArticleReview(api, payload);
 return Response.json({ok:true,id:result.id});
 }catch(e){console.error('manageBusinessArticle',e?.message);return reply('פעולת המאמר נכשלה. נסו שוב.',500);}
}
