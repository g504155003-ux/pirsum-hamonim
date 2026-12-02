import React, { useEffect, useState, useRef } from 'react';
import { Loader2, Eye, Save, Send, CheckCircle2, Circle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { articleAction } from './articleApi';
import {importArticleHtml} from './editor/articleImport';
import { createBusinessSlug } from '@/components/business/businessSlug';
import { ARTICLE_CATEGORIES, ARTICLE_TYPES, getTypeMeta } from './articleTypes';
import ImageUploadField from './ImageUploadField';
import EditorSection from './editor/EditorSection';
import ArticleContentEditor from './editor/ArticleContentEditor';
import ArticleCardPreview from './editor/ArticleCardPreview';
import ArticlePreviewOverlay from './editor/ArticlePreviewOverlay';
import ArticleAttachments from './editor/ArticleAttachments';
import { RICH_PREFIX, articleText, hasArticleContent } from './richArticle';

const businessCategory = (business) =>
  business?.main_category || (Array.isArray(business?.categories) ? business.categories[0] : '') || 'כללי';

const EMPTY = {
  business_id: '',
  content_type: 'article',
  category: ARTICLE_CATEGORIES[0],
  title: '',
  summary: '',
  content: '',
  cover_image_uri: '',
  gallery_uris: [],
  seo_title:'',seo_description:'',attachments: [], author_name: '', tags: '', cover_alt: '', show_phone: true, show_contact: true,
};

export default function ArticleEditorDialog({ open, onOpenChange, article, businesses, user, onSaved, emailImport, onEmailImported }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restored, setRestored] = useState(false);
  const [localSaved, setLocalSaved] = useState(false);
  const [uploads,setUploads]=useState({});
  const [focusMode,setFocusMode]=useState(false);
  const importingEmail=useRef(false);
  const uploading=Object.values(uploads).some(Boolean);
  const uploadState=(key,busy)=>setUploads(prev=>({...prev,[key]:busy}));
  const initial = useRef(null);
  const remoteQueue=useRef(Promise.resolve());
  const session=useRef(0), latestForm=useRef(form);
  latestForm.current=form;
  const [serverSaved,setServerSaved]=useState(false),[serverError,setServerError]=useState(false);
  const serverKey=article?.id ? 'article:'+article.id : 'new:'+(businesses[0]?.id||'');
  const draftKey = 'article-draft-v2:' + user?.email + ':' + (article?.id || businesses[0]?.id || 'new');

  useEffect(() => {
    if (!open) return;
    setError('');
    setPreviewOpen(false);
    setServerSaved(false);setServerError(false);const seq=++session.current;
    let next;
    if (article) {
      next = {
        business_id: article.business_id || '',
        content_type: article.content_type || 'article',
        category: article.category || ARTICLE_CATEGORIES[0],
        title: article.title || '',
        summary: article.summary || '',
        content: article.content || '',
        cover_image_uri: article.cover_image_uri || '',
        gallery_uris: article.gallery_uris || [],
        seo_title:article.seo_title||'',seo_description:article.seo_description||'',attachments: article.attachments || [], author_name: article.author_name || '', tags: article.tags || '', cover_alt: article.cover_alt || '', show_phone: article.show_phone !== false, show_contact: article.show_contact !== false,
      };
    } else {
      const first = businesses[0];
      next = { ...EMPTY, business_id: first?.id || '', category: businessCategory(first) };
    }
    initial.current = JSON.stringify(next);
    setRestored(false); setLocalSaved(false);
    try { const cached = JSON.parse(localStorage.getItem(draftKey) || 'null'); if (cached?.business_id === next.business_id) { next = {...next,...cached}; setRestored(true); } } catch {}
    setForm(next);
    const starting=JSON.stringify(next);
    if(next.business_id)articleAction('loadDraft',{id:article?.id,businessId:next.business_id,draftKey:serverKey}).then(r=>{if(seq===session.current&&r.draft&&JSON.stringify(latestForm.current)===starting&&!localStorage.getItem(draftKey)){setForm({...next,...r.draft});setRestored(true);}}).catch(()=>setServerError(true));
    return ()=>{session.current++;};
  }, [open, article, businesses, draftKey,serverKey]);

  useEffect(() => {
    if (!open || saving || !initial.current || !form.business_id || JSON.stringify(form) === initial.current) return;
    const timer = setTimeout(() => { try { localStorage.setItem(draftKey, JSON.stringify(form)); setLocalSaved(true); } catch { setLocalSaved(false); } }, 600);
    return () => clearTimeout(timer);
  }, [form, open, draftKey, saving]);
  useEffect(()=>{if(!open||saving||uploading||!form.business_id||JSON.stringify(form)===initial.current)return;setServerSaved(false);const timer=setTimeout(()=>{const snapshot=form;remoteQueue.current=remoteQueue.current.catch(()=>{}).then(()=>articleAction('autosave',{id:article?.id,form:snapshot,draftKey:serverKey})).then(()=>{if(latestForm.current===snapshot){setServerSaved(true);setServerError(false);}}).catch(()=>setServerError(true));},4500);return()=>clearTimeout(timer);},[form,open,saving,uploading,serverKey,article?.id]);
  const close = (next) => {
    if (!next && (saving || uploading)) return;
    if (!next && previewOpen) return;
    if (!next && JSON.stringify(form) !== initial.current) {
      try { localStorage.setItem(draftKey, JSON.stringify(form)); } catch { if (!window.confirm('לא ניתן לשמור את הטיוטה במכשיר. לצאת ללא שמירה?')) return; }
    }
    onOpenChange(next);
  };

  const set = (key, value) => {setLocalSaved(false);setForm((prev) => ({ ...prev, [key]: value }));};
  const sample=()=>{if(!window.confirm('לטעון תוכן לדוגמה במקום הטקסט הנוכחי?'))return;setForm(f=>({...f,title:'איך לבחור שירות מקצועי שמתאים לכם?',summary:'שלושה טיפים שימושיים לבחירת בעל מקצוע.',content:RICH_PREFIX+'<h2>מה כדאי לבדוק?</h2><p>לפני שמזמינים שירות, חשוב להבין מה כלול בו.</p><ol><li>בדקו ניסיון והמלצות.</li><li>השוו הצעות מחיר.</li><li>בררו את תנאי השירות.</li></ol><blockquote>בחירה נכונה מתחילה במידע ברור.</blockquote>'}));};
  const importEmail=async()=>{if(!emailImport||importingEmail.current)return;if(!window.confirm('להעתיק את תוכן המייל אל המאמר? ודאו שאין בו שמות נמענים, קישורים אישיים או מידע פרטי.'))return;importingEmail.current=true;uploadState('email',true);try{const r=await importArticleHtml(emailImport.html);setForm(f=>({...f,title:emailImport.title?.slice(0,120)||f.title,content:RICH_PREFIX+r.html}));if(r.skipped)setError(r.skipped+' תמונות לא הועברו. בדקו את המאמר לפני שליחה.');onEmailImported?.();}catch(e){setError(e.message||'ייבוא המייל נכשל');}finally{importingEmail.current=false;uploadState('email',false);}};
  const reset=()=>{if(!window.confirm('לנקות את כל השדות בעורך? המאמר השמור באתר לא יימחק.'))return;try{localStorage.removeItem(draftKey)}catch{}setServerSaved(false);setForm({...EMPTY,business_id:form.business_id,category:businessCategory(business)});};

  const business = businesses.find((b) => b.id === form.business_id);
  const typeMeta = getTypeMeta(form.content_type);
  const words = articleText(form.content).split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 200));

  const checks = [
    { label: 'כותרת ברורה', done: !!form.title.trim() },
    { label: 'תקציר קצר', done: !!form.summary.trim() },
    { label: 'תוכן המאמר', done: hasArticleContent(form.content) },
    { label: 'קטגוריה מתאימה', done: !!form.category },
    { label: 'תמונת שער (מומלץ)', done: !!form.cover_image_uri },
  ];

  const save = async (nextStatus) => {
    if(uploading)return;
    if (nextStatus !== 'draft' && (!form.title.trim() || !form.summary.trim() || !hasArticleContent(form.content) || !form.category)) {
      setError('יש למלא כותרת, תקציר ותוכן.');
      return;
    }
    if (!business) {
      setError('העסק המשויך לתוכן אינו פעיל, ולכן לא ניתן לשמור אותו כרגע.');
      return;
    }
    const status = nextStatus === 'draft' && article?.status === 'published' ? 'pending' : nextStatus;
    const payload = {
      ...form,
      business_name: business.name,
      business_slug: createBusinessSlug(business.id, business.name),
      owner_email: user.email,
      reading_minutes: Math.max(1, Math.round(words / 200)),
      status,
      rejection_reason: status === 'pending' ? null : article?.rejection_reason ?? null,
      submitted_at: status === 'pending' ? new Date().toISOString() : article?.submitted_at ?? null,
      published_at: article?.status === 'published' ? article.published_at ?? null : null,
    };

    setSaving(true);
    setError('');
    try {
      await remoteQueue.current.catch(()=>{});
      await articleAction(nextStatus==='pending'?'submit':'save',{id:article?.id,form:payload});
      await articleAction('clearDraft',{id:article?.id,businessId:form.business_id,draftKey:serverKey}).catch(()=>{});
      try { localStorage.removeItem(draftKey); } catch {}
      onSaved();
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || 'שמירת התוכן נכשלה, נסו שוב.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="w-[98vw] max-w-[1480px] h-[96vh] max-h-[96vh] overflow-y-auto p-0 gap-0" dir="rtl" onEscapeKeyDown={e=>{if(previewOpen||uploading||saving)e.preventDefault();}} onInteractOutside={e=>{if(previewOpen||uploading||saving)e.preventDefault();}}>
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-4 md:px-6 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 ps-6">
                <DialogTitle className="text-lg md:text-xl font-black text-slate-900">
                  {article ? 'עריכת מאמר או טיפ' : 'כתיבת מאמר או טיפ חדש'}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  {serverSaved ? '✓ הטיוטה נשמרה בשרת' : serverError ? 'שמירה בשרת לא זמינה; הטיוטה נשמרת במכשיר' : localSaved ? '✓ הטיוטה נשמרה במכשיר זה' : restored ? 'שוחזרה טיוטה' : 'התוכן יפורסם רק לאחר אישור מנהל המערכת.'}
                </DialogDescription>
              </div>
              <div className="flex-1" />
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => close(false)} disabled={saving || uploading} className="rounded-xl">
                  ביטול
                </Button>
                <Button variant="outline" onClick={() => save('draft')} disabled={saving || uploading} className="rounded-xl">
                  <Save className="w-4 h-4 ml-1.5" />
                  שמירת טיוטה
                </Button>
                <Button variant="outline" onClick={() => setPreviewOpen(true)} className="rounded-xl">
                  <Eye className="w-4 h-4 ml-1.5" />
                  תצוגה מקדימה
                </Button>
                <Button
                  onClick={() => save('pending')}
                  disabled={saving || uploading}
                  className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                >
                  {saving ? <Loader2 className="w-4 h-4 ml-1.5 animate-spin" /> : <Send className="w-4 h-4 ml-1.5" />}
                  שליחה לאישור
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 px-6 py-2 bg-teal-50 border-b text-xs text-teal-800"><span className="flex-1">{uploading?'מעלה קבצים, אין לסגור את העורך': 'עריכת מאמר · השינויים נשמרים מקומית'}</span><button type="button" onClick={()=>setFocusMode(v=>!v)} className="font-bold underline">{focusMode?'הצגת כל השדות':'מצב כתיבה ממוקד'}</button><button type="button" disabled={uploading||saving} onClick={sample} className="font-bold underline">טעינת תוכן לדוגמה</button><button type="button" disabled={uploading||saving} onClick={reset} className="font-bold underline">התחלה מחדש</button></div>
          {emailImport&&<div className="mx-6 mt-3 bg-teal-50 border border-teal-200 rounded-xl p-4 flex flex-wrap gap-3 items-center"><div className="flex-1"><b>מייל מוכן לייבוא למאמר</b><p className="text-sm">{emailImport.title} — יש לבדוק את התוכן ולהסיר מידע אישי לפני פרסום.</p></div><Button type="button" disabled={uploading} onClick={importEmail}>ייבוא מהמייל</Button></div>}
          {error && (
            <div role="alert" aria-live="assertive" className="mx-4 md:mx-6 mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold px-4 py-2.5">
              {error}
            </div>
          )}

          <div className={"grid gap-4 p-4 md:p-6 bg-slate-50 "+(focusMode?"grid-cols-1":"lg:grid-cols-[minmax(0,1fr)_320px]")}>
            <div className="space-y-4">
              <EditorSection step="01" title="פרטי התוכן">
                <label htmlFor="article-title" className="block font-bold text-slate-700 text-sm mb-1.5">
                  כותרת המאמר <span className="text-red-600">*</span>
                </label>
                <Input
                  id="article-title"
                  value={form.title}
                  maxLength={120}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="לדוגמה: 5 דברים שכדאי לבדוק לפני סוף שנת המס"
                  className="text-base md:text-lg font-bold h-12 rounded-xl"
                />
                <div className="text-[11px] text-slate-400 text-left mt-1">{form.title.length} / 120</div>

                <label htmlFor="article-summary" className="block font-bold text-slate-700 text-sm mb-1.5 mt-3">
                  תקציר קצר <span className="font-normal text-slate-400">– יוצג בכרטיס המאמר ובתוצאות החיפוש</span>
                </label>
                <Textarea
                  id="article-summary"
                  value={form.summary}
                  maxLength={220}
                  onChange={(e) => set('summary', e.target.value)}
                  placeholder="כתבו במשפט או שניים מה הקוראים יקבלו מהמאמר..."
                  className="min-h-[80px] rounded-xl"
                />
                <div className="text-[11px] text-slate-400 text-left mt-1">{form.summary.length} / 220</div>
              </EditorSection>

              <EditorSection step="02" title="תמונת שער" hint="מומלץ תמונה לרוחב ביחס 16:9">
                <ImageUploadField
                  value={form.cover_image_uri}
                  onChange={(v) => set('cover_image_uri', v)}
                  onBusyChange={b=>uploadState('cover',b)}
                  hint="JPG, PNG או WEBP · מיועדת לפרסום פומבי"
                />
                <label className="block text-sm mt-3">תיאור תמונת השער לנגישות</label><Input value={form.cover_alt} onChange={e=>set('cover_alt',e.target.value)} maxLength={250} placeholder="תיאור קצר של התמונה"/>
              </EditorSection>

              <EditorSection step="03" title="תוכן המאמר">
                <ArticleContentEditor value={form.content} onChange={(v) => set('content', v)} business={business} onBusyChange={b=>uploadState('body',b)} />
              </EditorSection>

              <EditorSection step="04" title="קבצים נלווים" hint="(רשות)"><ArticleAttachments value={form.attachments} onChange={v=>set('attachments',v)} onBusyChange={b=>uploadState('files',b)}/></EditorSection>
              <EditorSection step="05" title="תמונות נוספות" hint="(רשות)">
                <ImageUploadField
                  value={form.gallery_uris}
                  onChange={(v) => set('gallery_uris', v)}
                  multiple
                  onBusyChange={b=>uploadState('gallery',b)}
                  hint="תמונות נוספות יוצגו בגלריה בסוף המאמר"
                />
              </EditorSection>
            </div>

            <aside className={focusMode?"hidden":"space-y-4 lg:sticky lg:top-24 self-start"}>
              <EditorSection title="סיווג התוכן">
                <label className="block font-bold text-slate-700 text-sm mb-1.5">סוג התוכן</label>
                <Select value={form.content_type} onValueChange={(v) => set('content_type', v)}>
                  <SelectTrigger aria-label="בחירת סוג התוכן" className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ARTICLE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <label className="block font-bold text-slate-700 text-sm mt-3 mb-1">קטגוריה</label><Select value={form.category} onValueChange={v=>set('category',v)}><SelectTrigger aria-label="בחירת קטגוריה"><SelectValue/></SelectTrigger><SelectContent>{[...new Set([form.category,...ARTICLE_CATEGORIES])].filter(Boolean).map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                <label className="block font-bold text-slate-700 text-sm mt-3 mb-1">תגיות (מופרדות בפסיקים)</label><Input maxLength={300} value={form.tags} onChange={e=>set('tags',e.target.value)} placeholder="למשל: טיפים, עסקים"/>
              </EditorSection>

              <EditorSection title="העסק שמאחורי התוכן">
                <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 grid place-items-center font-bold shrink-0">
                    {(business?.name || 'ע').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-sm truncate">{business?.name || 'לא נבחר עסק'}</p>
                    <p className="text-[11px] text-slate-500">קטגוריה: {form.category || businessCategory(business)}</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  העסק נבחר אוטומטית לפי העסק שאליו נכנסתם; קישור לדף העסק יופיע בכל מאמר.
                </p>
                <label className="block font-bold text-sm mt-3">שם כותב המאמר (רשות)</label><Input value={form.author_name} maxLength={100} onChange={e=>set('author_name',e.target.value)} placeholder="שם בעל המקצוע"/><label className="flex items-center gap-2 text-sm mt-3"><input type="checkbox" checked={form.show_phone} onChange={e=>set('show_phone',e.target.checked)}/> הצגת כפתור התקשרות</label><label className="flex items-center gap-2 text-sm mt-2"><input type="checkbox" checked={form.show_contact} onChange={e=>set('show_contact',e.target.checked)}/> הצגת כפתור יצירת קשר</label>
              </EditorSection>

              <EditorSection title="תצוגה בגוגל"><label className="text-sm">כותרת SEO</label><Input maxLength={65} value={form.seo_title} onChange={e=>set('seo_title',e.target.value)} placeholder={form.title}/><label className="text-sm mt-2 block">תיאור SEO</label><Textarea maxLength={160} value={form.seo_description} onChange={e=>set('seo_description',e.target.value)} placeholder={form.summary}/><div className="border rounded-lg p-3 mt-3"><p className="text-xs text-slate-500">pirsum-hamonim.com</p><p className="text-blue-700 text-base">{form.seo_title||form.title||'כותרת המאמר'}</p><p className="text-xs text-slate-600">{form.seo_description||form.summary}</p></div></EditorSection>
              <EditorSection title="כך ייראה הכרטיס">
                <ArticleCardPreview
                  coverUri={form.cover_image_uri}
                  typeLabel={typeMeta.label}
                  category={form.category}
                  title={form.title}
                  summary={form.summary}
                  businessName={business?.name}
                />
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="mt-3 text-sm font-bold text-teal-700 hover:text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 rounded"
                >
                  פתיחת תצוגת המאמר המלא ←
                </button>
              </EditorSection>

              <EditorSection title="לפני השליחה">
                <ul className="space-y-2">
                  {checks.map((c) => (
                    <li key={c.label} className="flex items-center gap-2 text-sm text-slate-600">
                      {c.done ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      <span className={c.done ? 'text-slate-700' : ''}>{c.label}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-slate-400 mt-3">הפרסום ייעשה רק לאחר אישור מנהל האתר.</p>
              </EditorSection>
            </aside>
          </div>

        </DialogContent>
      </Dialog>

      <ArticlePreviewOverlay
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={form.title}
        summary={form.summary}
        content={form.content}
        coverUri={form.cover_image_uri}
        typeLabel={typeMeta.label}
        category={form.category}
        businessName={business?.name}
        readingMinutes={readingMinutes}
        galleryUris={form.gallery_uris}
        business={business}
        articleData={form}
      />
    </>
  );
}