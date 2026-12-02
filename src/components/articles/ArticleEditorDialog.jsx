import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { createBusinessSlug } from '@/components/business/businessSlug';
import { ARTICLE_CATEGORIES, ARTICLE_TYPES } from './articleTypes';
import ImageUploadField from './ImageUploadField';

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

  useEffect(() => {
    if (!open) return;
    setError('');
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

  const save = async (nextStatus) => {
    if (!form.title.trim() || !form.summary.trim() || !form.content.trim()) {
      setError('יש למלא כותרת, תקציר ותוכן.');
      return;
    }
    const business = businesses.find((b) => b.id === form.business_id);
    if (!business) {
      setError('יש לבחור את העסק שאליו משויך התוכן.');
      return;
    }
    const status = nextStatus === 'draft' && article?.status === 'published' ? 'pending' : nextStatus;
    const words = form.content.trim().split(/\s+/).length;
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{article ? 'עריכת תוכן' : 'פרסום תוכן חדש'}</DialogTitle>
          <DialogDescription>
            התוכן יפורסם במרכז הידע רק לאחר אישור מנהל המערכת.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 text-sm mb-1.5">העסק המפרסם</label>
              <Select value={form.business_id} onValueChange={(v) => set('business_id', v)}>
                <SelectTrigger><SelectValue placeholder="בחירת עסק" /></SelectTrigger>
                <SelectContent>
                  {businesses.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 text-sm mb-1.5">סוג התוכן</label>
              <Select value={form.content_type} onValueChange={(v) => set('content_type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ARTICLE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 text-sm mb-1.5">קטגוריה</label>
              <Select value={form.category} onValueChange={(v) => set('category', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ARTICLE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 text-sm mb-1.5">כותרת</label>
              <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="כותרת ברורה ומעניינת" />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 text-sm mb-1.5">תקציר</label>
            <Textarea
              value={form.summary}
              onChange={(e) => set('summary', e.target.value)}
              placeholder="תיאור קצר שיוצג בכרטיס התוכן"
              className="min-h-[70px]"
            />
          </div>

          <ImageUploadField
            label="תמונת שער"
            value={form.cover_image_uri}
            onChange={(v) => set('cover_image_uri', v)}
            hint="מומלץ תמונה רוחבית ביחס 16:9 (נשמרת באחסון פרטי ומוצגת בקישור מאובטח)"
          />

          <div>
            <label className="block font-bold text-slate-700 text-sm mb-1.5">תוכן</label>
            <Textarea
              value={form.content}
              onChange={(e) => set('content', e.target.value)}
              placeholder={'כתבו את התוכן כאן.\n\nפסקה חדשה מופרדת בשורה ריקה.\n## כותרת משנה\n- נקודה ברשימה'}
              className="min-h-[220px] leading-7"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              לשורה ריקה בין פסקאות, ## לפני כותרת משנה, ו- לפני כל פריט ברשימה.
            </p>
          </div>

          <ImageUploadField
            label="תמונות נוספות"
            value={form.gallery_uris}
            onChange={(v) => set('gallery_uris', v)}
            multiple
            hint="אפשר להוסיף עד מספר תמונות לתוכן (נשמרות באחסון פרטי)"
          />

          {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

          <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-slate-100">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>ביטול</Button>
            <Button variant="outline" onClick={() => save('draft')} disabled={saving}>שמירת טיוטה</Button>
            <Button onClick={() => save('pending')} disabled={saving} className="bg-teal-600 hover:bg-teal-700 text-white">
              {saving && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
              שליחה לאישור
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}