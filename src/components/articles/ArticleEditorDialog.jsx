import React, { useEffect, useState } from 'react';
import { Loader2, Eye, Save, Send, CheckCircle2, Circle } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { createBusinessSlug } from '@/components/business/businessSlug';
import { ARTICLE_CATEGORIES, ARTICLE_TYPES, getTypeMeta } from './articleTypes';
import ImageUploadField from './ImageUploadField';
import EditorSection from './editor/EditorSection';
import ArticleContentEditor from './editor/ArticleContentEditor';
import ArticleCardPreview from './editor/ArticleCardPreview';
import ArticlePreviewOverlay from './editor/ArticlePreviewOverlay';

const EMPTY = {
  business_id: '',
  content_type: 'article',
  category: ARTICLE_CATEGORIES[0],
  title: '',
  summary: '',
  content: '',
  cover_image_uri: '',
  gallery_uris: [],
};

export default function ArticleEditorDialog({ open, onOpenChange, article, businesses, user, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setPreviewOpen(false);
    if (article) {
      setForm({
        business_id: article.business_id || '',
        content_type: article.content_type || 'article',
        category: article.category || ARTICLE_CATEGORIES[0],
        title: article.title || '',
        summary: article.summary || '',
        content: article.content || '',
        cover_image_uri: article.cover_image_uri || '',
        gallery_uris: article.gallery_uris || [],
      });
    } else {
      setForm({ ...EMPTY, business_id: businesses[0]?.id || '' });
    }
  }, [open, article, businesses]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const business = businesses.find((b) => b.id === form.business_id);
  const typeMeta = getTypeMeta(form.content_type);
  const words = form.content.trim() ? form.content.trim().split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.round(words / 200));

  const checks = [
    { label: 'כותרת ברורה', done: !!form.title.trim() },
    { label: 'תקציר קצר', done: !!form.summary.trim() },
    { label: 'תוכן המאמר', done: !!form.content.trim() },
    { label: 'קטגוריה מתאימה', done: !!form.category },
    { label: 'תמונת שער (מומלץ)', done: !!form.cover_image_uri },
  ];

  const save = async (nextStatus) => {
    if (!form.title.trim() || !form.summary.trim() || !form.content.trim()) {
      setError('יש למלא כותרת, תקציר ותוכן.');
      return;
    }
    if (!business) {
      setError('יש לבחור את העסק שאליו משויך התוכן.');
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
      if (article?.id) await base44.entities.BusinessArticle.update(article.id, payload);
      else await base44.entities.BusinessArticle.create(payload);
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
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[94vh] overflow-y-auto p-0 gap-0" dir="rtl">
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-4 md:px-6 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 ps-6">
                <DialogTitle className="text-lg md:text-xl font-black text-slate-900">
                  {article ? 'עריכת מאמר או טיפ' : 'כתיבת מאמר או טיפ חדש'}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  התוכן יפורסם במרכז הידע רק לאחר אישור מנהל המערכת.
                </DialogDescription>
              </div>
              <div className="flex-1" />
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving} className="rounded-xl">
                  ביטול
                </Button>
                <Button variant="outline" onClick={() => save('draft')} disabled={saving} className="rounded-xl">
                  <Save className="w-4 h-4 ml-1.5" />
                  שמירת טיוטה
                </Button>
                <Button variant="outline" onClick={() => setPreviewOpen(true)} className="rounded-xl">
                  <Eye className="w-4 h-4 ml-1.5" />
                  תצוגה מקדימה
                </Button>
                <Button
                  onClick={() => save('pending')}
                  disabled={saving}
                  className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                >
                  {saving ? <Loader2 className="w-4 h-4 ml-1.5 animate-spin" /> : <Send className="w-4 h-4 ml-1.5" />}
                  שליחה לאישור
                </Button>
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" aria-live="assertive" className="mx-4 md:mx-6 mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold px-4 py-2.5">
              {error}
            </div>
          )}

          <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4 p-4 md:p-6 bg-slate-50">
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
                  hint="JPG, PNG או WEBP (נשמרת באחסון פרטי ומוצגת בקישור מאובטח)"
                />
              </EditorSection>

              <EditorSection step="03" title="תוכן המאמר">
                <ArticleContentEditor value={form.content} onChange={(v) => set('content', v)} />
              </EditorSection>

              <EditorSection step="04" title="תמונות נוספות" hint="(רשות)">
                <ImageUploadField
                  value={form.gallery_uris}
                  onChange={(v) => set('gallery_uris', v)}
                  multiple
                  hint="אפשר להוסיף מספר תמונות שיוצגו בגוף המאמר (נשמרות באחסון פרטי)"
                />
              </EditorSection>
            </div>

            <aside className="space-y-4">
              <EditorSection title="סיווג התוכן">
                <label className="block font-bold text-slate-700 text-sm mb-1.5">העסק המפרסם</label>
                <Select value={form.business_id} onValueChange={(v) => set('business_id', v)}>
                  <SelectTrigger aria-label="בחירת העסק המפרסם" className="rounded-xl"><SelectValue placeholder="בחירת עסק" /></SelectTrigger>
                  <SelectContent>
                    {businesses.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <label className="block font-bold text-slate-700 text-sm mb-1.5 mt-3">סוג התוכן</label>
                <Select value={form.content_type} onValueChange={(v) => set('content_type', v)}>
                  <SelectTrigger aria-label="בחירת סוג התוכן" className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ARTICLE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <label className="block font-bold text-slate-700 text-sm mb-1.5 mt-3">קטגוריה</label>
                <Select value={form.category} onValueChange={(v) => set('category', v)}>
                  <SelectTrigger aria-label="בחירת קטגוריה" className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ARTICLE_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </EditorSection>

              <EditorSection title="העסק שמאחורי התוכן">
                <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 grid place-items-center font-bold shrink-0">
                    {(business?.name || 'ע').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-sm truncate">{business?.name || 'לא נבחר עסק'}</p>
                    <p className="text-[11px] text-slate-500">קישור לדף העסק יופיע בכל מאמר</p>
                  </div>
                </div>
              </EditorSection>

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
      />
    </>
  );
}