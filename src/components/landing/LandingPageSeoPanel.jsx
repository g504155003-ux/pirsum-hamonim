import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Globe, Search, AlertTriangle, CheckCircle2, Eye } from 'lucide-react';
import { extractSeoFromConfig } from '@/lib/landingPageSeo';
import { createLandingPageSlug } from '@/lib/landingPageSlug';
import { createBusinessSlug } from '@/components/business/businessSlug';

const TITLE_MAX = 70;
const DESC_MAX = 160;

export default function LandingPageSeoPanel({ open, onOpenChange, landingPage, landingPageId, business, config, onSaved }) {
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoImage, setSeoImage] = useState('');
  const [isIndexed, setIsIndexed] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (landingPage) {
      setSeoTitle(landingPage.seo_title || '');
      setSeoDescription(landingPage.seo_description || '');
      setSeoImage(landingPage.seo_image || '');
      setIsIndexed(landingPage.is_indexed !== false);
    }
  }, [landingPage, open]);

  // חילוץ אוטומטי ל-placeholder (ללא דריסה)
  const auto = useMemo(() => {
    try {
      return extractSeoFromConfig(config || { blocks: [] }, business);
    } catch {
      return { title: '', description: '', image: '' };
    }
  }, [config, business]);

  const previewTitle = (seoTitle || auto.title || business?.name || 'דף נחיתה').slice(0, TITLE_MAX);
  const previewDesc = (seoDescription || auto.description || business?.description || '').slice(0, DESC_MAX);
  const bizSlug = business ? createBusinessSlug(business.id, business.name) : '';
  const pageSlug = landingPage ? createLandingPageSlug(landingPage.name, landingPageId) : '';
  const previewUrl = `pirsum-hamonim.com/lp/${bizSlug}/${pageSlug}`;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await base44.entities.LandingPage.update(landingPageId, {
        seo_title: seoTitle.trim() || null,
        seo_description: seoDescription.trim() || null,
        seo_image: seoImage.trim() || null,
        is_indexed: isIndexed,
      });
      toast.success('הגדרות ה-SEO נשמרו בהצלחה');
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      toast.error('שגיאה בשמירת ה-SEO: ' + (err.message || ''));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Globe className="w-5 h-5 text-teal-600" />
            SEO וחשיפה בגוגל
          </DialogTitle>
          <DialogDescription>
            הגדרת כותרת ותיאור שיופיעו בתוצאות החיפוש של גוגל, ובחירה האם לכלול את הדף באינדקס.
            שדות ריקים יחולצו אוטומטית מתוכן הדף.
          </DialogDescription>
        </DialogHeader>

        {/* SERP Preview */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> תצוגה מקדימה בגוגל
          </p>
          <div className="font-sans">
            <p className="text-sm text-emerald-700 leading-snug truncate">{previewUrl}</p>
            <p className="text-lg text-[#1a0dab] hover:underline cursor-pointer leading-snug truncate">{previewTitle}</p>
            <p className="text-sm text-slate-600 leading-snug line-clamp-2">{previewDesc}</p>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="seo-title" className="text-sm font-semibold">כותרת SEO</Label>
            <span className={`text-xs ${seoTitle.length > TITLE_MAX ? 'text-red-600' : 'text-slate-400'}`}>
              {seoTitle.length}/{TITLE_MAX}
            </span>
          </div>
          <Input
            id="seo-title"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value.slice(0, TITLE_MAX + 20))}
            placeholder={auto.title || 'מולא אוטומטית מתוכן הדף'}
            maxLength={TITLE_MAX + 20}
          />
          <p className="text-xs text-slate-400">ריק = חילוץ אוטומטי מהבלוקים. מומלץ עד 70 תווים.</p>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="seo-desc" className="text-sm font-semibold">תיאור SEO</Label>
            <span className={`text-xs ${seoDescription.length > DESC_MAX ? 'text-red-600' : 'text-slate-400'}`}>
              {seoDescription.length}/{DESC_MAX}
            </span>
          </div>
          <Textarea
            id="seo-desc"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value.slice(0, DESC_MAX + 40))}
            placeholder={auto.description || 'מולא אוטומטית מתוכן הדף'}
            rows={3}
            maxLength={DESC_MAX + 40}
          />
          <p className="text-xs text-slate-400">ריק = חילוץ אוטומטי. מומלץ עד 160 תווים.</p>
        </div>

        {/* Image */}
        <div className="space-y-1.5">
          <Label htmlFor="seo-image" className="text-sm font-semibold">תמונת SEO (אופציונלי)</Label>
          <Input
            id="seo-image"
            value={seoImage}
            onChange={(e) => setSeoImage(e.target.value)}
            placeholder={auto.image || 'מולא אוטומטית מתמונות הדף/העסק'}
          />
        </div>

        {/* Index toggle */}
        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <Label htmlFor="seo-index" className="text-sm font-semibold flex items-center gap-1.5">
                <Search className="w-4 h-4 text-teal-600" />
                הצג דף זה בתוצאות החיפוש של גוגל
              </Label>
              <p className="text-xs text-slate-500 mt-0.5">כאשר מופעל — הדף ייכלל ב-sitemap ויקבל תגית index.</p>
            </div>
            <Switch
              id="seo-index"
              checked={isIndexed}
              onCheckedChange={setIsIndexed}
              className={isIndexed ? 'data-[state=checked]:bg-teal-600' : ''}
            />
          </div>

          {isIndexed ? (
            <div className="flex gap-2 rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-800">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>
                <strong>היתרון:</strong> הדף ייחשף לגולשים שמחפשים את השירות שלך בגוגל, וגוגל יאנדקס אותו מהר יותר.
                ודא שהתוכן מוכן ומקצועי לפני ההפעלה.
              </p>
            </div>
          ) : (
            <div className="flex gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>
                <strong>החיסרון בפרסום דף שאינו מוכן:</strong> אם תפרסם דף לא מוכן וגוגל יאנדקס אותו, התוצאה עלולה
                להיראות לא מקצועית, לפגוע בדירוג העתידי של הדף, ולהיות קשה להסרה מהאינדקס בשלב מאוחר יותר.
                כיבוי ההגדרה מסיר את הדף מה-sitemap ומונע אינדקס.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>ביטול</Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-teal-600 hover:bg-teal-700 text-white">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin ml-1" /> : <Globe className="w-4 h-4 ml-1" />}
            שמירת הגדרות SEO
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}