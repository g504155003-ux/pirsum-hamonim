import { absoluteImageUrl } from '@/lib/topicCovers';
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Button } from '@/components/ui/button';
import { Palette, Save, Wand2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { emailShell, h1, p, button, notice, card } from '@/lib/mchadashEmail';

const escapeHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/**
 * גוף ברירת המחדל של המייל הפרסומי / בקשת ההמלצה, בבלוקים של מ׳חדש.
 * השרת עוטף את הגוף ב-emailShell (generateEmailTemplate), לכן כאן רק התוכן.
 * esc — פונקציית בריחה לתוכן המשתמש (בתצוגה המקדימה: escapeHtml; בשליחה: כמו שהיה).
 */
export function buildDefaultPromotionEmailBody({ business, businessUrl, businessImage, emailType, esc = (v) => v }) {
  const name = esc(business.name);
  if (emailType === 'recommendation') {
    return [
    h1('שלום יקר/ה!'),
    p(`אני בעל/ת העסק <strong>"${name}"</strong>.`),
    p('שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!'),
    card(
      `<div style="font-size:19px;font-weight:800;color:#11457a;margin:0 0 6px;">נשמח מאוד להמלצה שלך</div><div>ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות</div>`,
      { image: businessImage || undefined }
    ),
    button(businessUrl, 'לחץ כאן להמליץ'),
    notice('תשובה למייל זה תגיע ישירות אליי.', 'יש לך שאלות?')].
    join('');
  }
  const locations = business.locations && business.locations.length > 0 ?
  `<div style="margin-top:10px;font-size:14px;color:#5b7593;">${esc(business.locations.join(', '))}</div>` :
  '';
  return [
  h1('המלצה חמה בשבילך'),
  p(`${name} חושב/ת שהעסק הזה בדיוק בשבילך:`),
  card(
    `<div style="font-size:21px;font-weight:900;color:#11457a;margin:0 0 8px;">${name}</div><div>${esc(business.description)}</div>${locations}`,
    { image: businessImage || undefined }
  ),
  button(businessUrl, 'לפרטים נוספים וצפייה בעסק'),
  p('מ׳חדש - הקהילה של העסקים החרדיים', { muted: true, small: true, center: true })].
  join('');
}

const COLOR_THEMES = [
{
  name: 'סגול קלאסי',
  gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  button: '#8b5cf6',
  pattern: ''
},
{
  name: 'כחול אלגנטי',
  gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  button: '#0ea5e9',
  pattern: ''
},
{
  name: 'ירוק טבעי',
  gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  button: '#10b981',
  pattern: ''
},
{
  name: 'כתום חם',
  gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  button: '#f97316',
  pattern: ''
},
{
  name: 'ורוד עדין',
  gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  button: '#ec4899',
  pattern: ''
},
{
  name: 'אדום אנרגטי',
  gradient: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)',
  button: '#ef4444',
  pattern: ''
},
{
  name: 'טורקיז מרענן',
  gradient: 'linear-gradient(135deg, #13547a 0%, #80d0c7 100%)',
  button: '#06b6d4',
  pattern: ''
},
{
  name: 'זהב מלכותי',
  gradient: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
  button: '#d97706',
  pattern: ''
},
{
  name: 'כחול-סגול',
  gradient: 'linear-gradient(135deg, #8e2de2 0%, #4a00e0 100%)',
  button: '#7c3aed',
  pattern: ''
},
{
  name: 'ורוד-סגול',
  gradient: 'linear-gradient(135deg, #c471f5 0%, #fa71cd 100%)',
  button: '#d946ef',
  pattern: ''
},
{
  name: 'סגול + כוכבים',
  gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  button: '#8b5cf6',
  pattern: 'radial-gradient(circle at 20% 50%, white 2px, transparent 2px), radial-gradient(circle at 60% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 70%, white 2px, transparent 2px), radial-gradient(circle at 30% 80%, white 1px, transparent 1px)'
},
{
  name: 'כחול + נקודות',
  gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  button: '#0ea5e9',
  pattern: 'radial-gradient(circle at 10% 20%, rgba(255,255,255,0.3) 1px, transparent 1px), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.3) 1px, transparent 1px), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.2) 2px, transparent 2px)'
}];


export default function EmailPreview({ isOpen, onClose, user, business, emailType = 'promotion', linkUrlOverride = null, landingHtmlOverride = null, savedDesignHtml = null, onDesign = null }) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!business) return;
    if (business.email_theme_index !== undefined && business.email_theme_index !== null) {
      setSelectedTheme(business.email_theme_index);
    }
  }, [business]);

  if (!business || !user) return null;

  const businessUrl = linkUrlOverride || `${window.location.origin}${createBusinessUrl(business.id, business.name)}`;
  const businessImage = absoluteImageUrl(business.image_urls?.[0]) || '';

  const currentTheme = COLOR_THEMES[selectedTheme];

  const previewBody = landingHtmlOverride || savedDesignHtml ||
  buildDefaultPromotionEmailBody({ business, businessUrl, businessImage, emailType, esc: escapeHtml });
  const previewDoc = emailShell({
    title: landingHtmlOverride ? 'מייל דף הנחיתה' : emailType === 'recommendation' ? 'מייל בקשת המלצה' : 'מייל פרסומי',
    body: previewBody
  });

  const handleSaveTheme = async () => {
    setIsSaving(true);
    try {
      await base44.entities.Business.update(business.id, {
        email_theme_index: selectedTheme
      });
      alert('✅ הצבעים נשמרו בהצלחה! המיילים הבאים ישתמשו בעיצוב החדש');
    } catch (error) {
      console.error('Failed to save theme:', error);
      alert('שגיאה בשמירת העיצוב');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle>תצוגה מקדימה - {landingHtmlOverride ? 'מייל דף הנחיתה' : emailType === 'recommendation' ? 'מייל בקשת המלצה' : 'מייל פרסומי'}</DialogTitle>
                        {!landingHtmlOverride &&
            <div className="flex items-center gap-2">
                            {onDesign &&
              <Button
                onClick={onDesign}
                className="gap-2 bg-teal-600 hover:bg-teal-700">
                
                                <Wand2 className="w-4 h-4" />
                                עצב
                            </Button>}
                            






              
                        </div>}
                    </div>
                </DialogHeader>
                
                <div className="flex gap-6">
                    {/* Color Picker Sidebar */}
                    {showColorPicker &&
          <div className="w-64 flex-shrink-0 border-l pl-4 hidden">
                            <h3 className="font-bold text-lg mb-4 text-right">בחר עיצוב למייל</h3>
                            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                                {COLOR_THEMES.map((theme, index) =>
              <button
                key={index}
                onClick={() => setSelectedTheme(index)}
                className={`w-full text-right p-3 rounded-lg border-2 transition-all ${
                selectedTheme === index ? 'border-purple-500 shadow-lg' : 'border-gray-200 hover:border-gray-300'}`
                }>
                
                                        <div className="flex items-center gap-3">
                                            <div
                    className="w-12 h-12 rounded-lg flex-shrink-0"
                    style={{
                      background: theme.gradient,
                      backgroundImage: theme.pattern ? `${theme.pattern}, ${theme.gradient}` : theme.gradient,
                      backgroundSize: theme.pattern ? '100px 100px, 100%' : '100%'
                    }} />
                  
                                            <div className="flex-1">
                                                <p className="font-semibold text-sm">{theme.name}</p>
                                                <div
                      className="w-full h-2 rounded mt-1"
                      style={{ background: theme.button }} />
                    
                                            </div>
                                        </div>
                                    </button>
              )}
                            </div>
                            <Button
              onClick={handleSaveTheme}
              disabled={isSaving}
              className="w-full mt-4 bg-purple-600 hover:bg-purple-700">
              
                                <Save className="w-4 h-4 ml-2" />
                                {isSaving ? 'שומר...' : 'שמור עיצוב'}
                            </Button>
                            <p className="text-xs text-gray-500 mt-2 text-right">
                                העיצוב ישמר וישתמש בכל המיילים הבאים
                            </p>
                        </div>
          }
                    
                    {/* Email Preview — אותה מעטפת מ׳חדש שהשרת עוטף בה את המייל */}
                    <div className="flex-1 rounded-xl overflow-hidden" style={{ background: '#fdf8ec' }}>
                        <iframe
              title="תצוגה מקדימה של המייל"
              sandbox=""
              srcDoc={previewDoc}
              style={{ width: '100%', height: '70vh', border: 0, display: 'block', background: '#fdf8ec' }} />
                    </div>
                </div>
            </DialogContent>
        </Dialog>);

}