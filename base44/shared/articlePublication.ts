import {escapeHtml} from './escapeHtml.ts';
export const articleFields=['title','summary','content','content_type','category','cover_image_uri','cover_alt','author_name','tags','gallery_uris','attachments','show_phone','show_contact','seo_title','seo_description','reading_minutes'];
export const snapshot=(article)=>Object.fromEntries(articleFields.map(k=>[k,article[k]]).filter(([,v])=>v!==undefined));
export const articleValid=(article)=>Boolean(article?.title?.trim()&&article?.summary?.trim()&&article?.category?.trim()&&(String(article.content||'').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').trim()||/<img\s/i.test(article.content)));
export async function notifyArticleReview(api, article) {
  const subject = 'מאמר ממתין לאישור ב״פרסום המונים״';
  const html = '<div dir="rtl"><h2>מאמר ממתין לאישור</h2><p>העסק ' +
    escapeHtml(article.business_name) + ' שלח לאישור את המאמר ״' +
    escapeHtml(article.title) + '״.</p><p><a href="https://pirsum-hamonim.com/AdminArticles">לבדיקת המאמר בעמוד ניהול התכנים</a></p></div>';
  try {
    const result = await api.asServiceRole.functions.invoke('sendEmailViaResend', {
      to: 'g504155003@gmail.com', subject, html, email_type: 'article_review',
      business_id: article.business_id, business_name: article.business_name, defer_if_restricted: true,
    });
    if (result?.data?.success === false) console.error('article review notification', result.data.error);
  } catch (e) {
    console.error('article review notification', e?.message);
  }
}

export async function notifyArticle(api,article,kind,reason=''){
  try{
    const db=api.asServiceRole.entities;
    const business=await db.Business.get(article.business_id);
    if(!article.owner_email||business.notif_master_enabled===false||business.notif_business_management===false)return;
    // Never send to caller-supplied recipients. The verified business owner is the recipient.
    if(business.owner_email&&business.owner_email!==article.owner_email)return;
    const subject=kind==='approved'?'המאמר שלכם אושר ופורסם':kind==='scheduled'?'המאמר שלכם אושר לפרסום מתוזמן':'נדרש עדכון למאמר שלכם';
    const articleId = article.revision_of || article.id;
    const articleLink = (kind === 'approved' || kind === 'scheduled') && articleId
      ? '<p><a href="https://pirsum-hamonim.com/articles/' + encodeURIComponent(articleId) + '">' +
        (kind === 'scheduled' ? 'למאמר באתר במועד הפרסום' : 'לקריאת המאמר באתר') + '</a></p>'
      : '';
    const html='<div dir="rtl"><h2>'+escapeHtml(subject)+'</h2><p>'+escapeHtml(article.title)+'</p>'+(reason?'<p>'+escapeHtml(reason)+'</p>':'')+articleLink+'<p><a href="https://pirsum-hamonim.com/MyArticles">לניהול המאמרים</a></p></div>';
    await api.asServiceRole.functions.invoke('sendEmailViaResend',{to:article.owner_email,subject,html,business_id:article.business_id,business_name:article.business_name,email_type:'article_status',defer_if_restricted:true});
  }catch(e){console.error('article notification',e?.message);}
}
export async function publishArticle(api,article){
  const db=api.asServiceRole.entities;
  if(!articleValid(article)||!['pending','scheduled'].includes(article.status))throw Error('Invalid publication state');
  const business=await db.Business.get(article.business_id);
  if(!business?.is_active||(business.owner_email&&business.owner_email!==article.owner_email))throw Error('Inactive business or owner mismatch');
  if(article.revision_of){
    const original=await db.BusinessArticle.get(article.revision_of);
    if(!original||original.status!=='published'||original.business_id!==article.business_id||original.owner_email!==article.owner_email)throw Error('Original not available');
    await db.ArticleVersion.create({article_id:original.id,owner_email:original.owner_email,snapshot:JSON.stringify(snapshot(original)),saved_at:new Date().toISOString()});
    await db.BusinessArticle.update(original.id,{...snapshot(article),rejection_reason:null});
    // Preserve the revision record as private history only if deletion fails.
    await db.BusinessArticle.delete(article.id);
    return original.id;
  }
  await db.BusinessArticle.update(article.id,{status:'published',published_at:new Date().toISOString(),scheduled_at:null,rejection_reason:null});
  return article.id;
}
