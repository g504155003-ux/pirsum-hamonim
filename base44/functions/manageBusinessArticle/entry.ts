import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
const reply=(error,status=400)=>Response.json({error},{status});
const fields=['title','summary','content','content_type','category','cover_image_uri','cover_alt','author_name','tags','gallery_uris','attachments','show_phone','show_contact'];
const text=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const url=(v)=>typeof v==='string'&&/^https:\/\//i.test(v);
const clean=(f)=>({title:text(f.title,120),summary:text(f.summary,220),content:text(f.content,180000),content_type:['article','tip','guide','update'].includes(f.content_type)?f.content_type:'article',category:text(f.category,150),cover_image_uri:text(f.cover_image_uri,2000),cover_alt:text(f.cover_alt,250),author_name:text(f.author_name,100),tags:text(f.tags,300),gallery_uris:Array.isArray(f.gallery_uris)?f.gallery_uris.filter(v=>typeof v==='string').slice(0,20):[],attachments:Array.isArray(f.attachments)?f.attachments.filter(v=>v&&url(v.url)).slice(0,10).map(v=>({name:text(v.name,250),url:text(v.url,2000)})):[],show_phone:f.show_phone!==false,show_contact:f.show_contact!==false});
const bodyText=(s)=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').trim();
const valid=f=>f.title.trim()&&f.summary.trim()&&f.category.trim()&&(bodyText(f.content)||/<img\s/i.test(f.content));
const slug=(b)=>b.name.trim().replace(/\s+/g,'-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g,'')+'-'+b.id.slice(0,8);
const get=async(entity,id)=>id?await entity.get(id).catch(e=>e.status===404?null:Promise.reject(e)):null;
export default async function(req){
 try{
 const api=createClientFromRequest(req);const user=await api.auth.me().catch(()=>null);if(!user)return reply('נדרשת התחברות',401);
 const {action,id,form,businessId,draftKey}=await req.json().catch(()=>({}));const db=api.asServiceRole.entities;const articles=db.BusinessArticle;const drafts=db.ArticleWorkingDraft;
 const existing=await get(articles,id);
 if(id&&!existing)return reply('המאמר לא נמצא',404);
 if(existing&&existing.owner_email!==user.email&&user.role!=='admin')return reply('אין הרשאה',403);
 if(action==='approve'){
   if(user.role!=='admin')return reply('רק מנהל רשאי לפרסם',403);
   if(!existing||existing.status!=='pending'||!valid(existing))return reply('המאמר אינו מוכן לאישור');
   if(existing.revision_of){const original=await get(articles,existing.revision_of);if(!original||original.status!=='published'||original.business_id!==existing.business_id||original.owner_email!==existing.owner_email)return reply('הגרסה המקורית אינה זמינה',409);
     const patch=Object.fromEntries(fields.map(k=>[k,existing[k]]).filter(([,v])=>v!==undefined));await articles.update(original.id,{...patch,reading_minutes:existing.reading_minutes, rejection_reason:null});await articles.delete(existing.id);
     return Response.json({ok:true,id:original.id});
   }
   await articles.update(existing.id,{status:'published',published_at:new Date().toISOString(),rejection_reason:null});return Response.json({ok:true,id:existing.id});
 }
 if(action==='delete'){if(!existing)return reply('חסר מזהה');if(existing.status==='published'&&user.role!=='admin'){const revisions=await articles.filter({revision_of:existing.id},{limit:100});if(revisions.items?.length)return reply('יש למחוק קודם את הטיוטה המעודכנת',409);}await articles.delete(existing.id);return Response.json({ok:true});}
 const bid=existing?.business_id||form?.business_id||businessId;
 const b=await get(db.Business,bid);if(!b||!b.is_active||!(b.owner_email===user.email||b.created_by_id===user.id||b.created_by===user.email||user.role==='admin'))return reply('אין הרשאה לעסק פעיל זה',403);
 if(['loadDraft','autosave','clearDraft'].includes(action)){
   if(typeof draftKey!=='string'||draftKey.length>150)return reply('מזהה טיוטה לא תקין');
   const page=await drafts.filter({owner_email:user.email,draft_key:draftKey,business_id:b.id},{limit:5});const rows=page.items||[];const row=rows[0];
   if(action==='loadDraft')return Response.json({draft:row?JSON.parse(row.payload):null,saved_at:row?.saved_at});
   if(action==='clearDraft'){for(const item of rows)await drafts.delete(item.id);return Response.json({ok:true});}
   if(!form||typeof form!=='object')return reply('חסר תוכן');
   const payload=JSON.stringify({...clean(form),business_id:b.id});const record={owner_email:user.email,draft_key:draftKey,business_id:b.id,payload,saved_at:new Date().toISOString()};
   if(row)await drafts.update(row.id,record);else await drafts.create(record);
   return Response.json({ok:true,saved_at:record.saved_at});
 }
 if(!['save','submit'].includes(action))return reply('פעולה לא תקינה');
 if(existing&&existing.status==='published'&&action==='submit'&&!form)return reply('יש לערוך גרסה חדשה');
 const data=clean(form||existing||{});const pending=action==='submit';
 if(pending&&!valid(data))return reply('יש למלא כותרת, תקציר ותוכן');
 const payload={...data,business_id:b.id,business_name:b.name,business_slug:slug(b),owner_email:existing?.owner_email||user.email,reading_minutes:Math.max(1,Math.ceil(bodyText(data.content).split(/\s+/).filter(Boolean).length/200)),status:pending?'pending':'draft',rejection_reason:null,submitted_at:pending?new Date().toISOString():null,published_at:null};
 let result;
 if(existing?.status==='published'){
   const page=await articles.filter({revision_of:existing.id,owner_email:existing.owner_email},{limit:10});const revision=page.items?.[0];payload.revision_of=existing.id;
   result=revision?await articles.update(revision.id,payload):await articles.create(payload);
 }else if(existing)result=await articles.update(existing.id,payload);
 else result=await articles.create(payload);
 return Response.json({ok:true,id:result.id});
 }catch(e){console.error('manageBusinessArticle',e?.message);return reply('פעולת המאמר נכשלה. נסו שוב.',500);}
}
