import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Loader2, X, FileText, Layout, UtensilsCrossed, ShoppingBag, Wrench, GraduationCap, Scissors, Briefcase } from 'lucide-react';
import { TEMPLATE_CATEGORIES, generateTemplateConfig } from '@/lib/landingTemplates';
import { createLandingPageSlug } from '@/lib/landingPageSlug';

const ICON_MAP = { FileText, Layout, UtensilsCrossed, ShoppingBag, Wrench, GraduationCap, Scissors, Briefcase };

export default function TemplatePickerModal({ business, onCreated, onClose }) {
  const [isCreating, setIsCreating] = useState(false);

  const handleSelect = async (templateId) => {
    setIsCreating(true);
    try {
      const config = generateTemplateConfig(templateId, business, null);
      const templateMeta = TEMPLATE_CATEGORIES.find(t => t.id === templateId);
      const pageName = templateId === 'blank' ? 'דף חדש' : templateMeta?.label || 'דף נחיתה';
      const record = await base44.entities.LandingPage.create({
        business_id: business.id,
        owner_email: business.owner_email || '',
        name: pageName,
        config: JSON.stringify(config),
        is_active: false,
        template_source: templateId,
      });
      await base44.entities.LandingPage.update(record.id, { slug: createLandingPageSlug(pageName, record.id) });
      onCreated(record.id);
    } catch (err) {
      toast.error('שגיאה ביצירת דף הנחיתה: ' + (err.message || ''));
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()} dir="rtl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900">בחירת תבנית לדף נחיתה</h2>
            <p className="text-sm text-slate-500 mt-0.5">{business.name} — בחרו תבנית או התחילו מדף ריק</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6">
          {isCreating ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-teal-600 mb-4" />
              <p className="text-slate-600 font-medium">יוצר דף נחיתה...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {TEMPLATE_CATEGORIES.map((tmpl) => {
                const Icon = ICON_MAP[tmpl.icon] || FileText;
                const isBlank = tmpl.id === 'blank';
                return (
                  <button
                    key={tmpl.id}
                    onClick={() => handleSelect(tmpl.id)}
                    className={`flex flex-col items-center gap-3 p-6 border-2 rounded-xl transition-all text-center group ${
                      isBlank
                        ? 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                        : 'border-slate-200 hover:border-teal-400 hover:bg-teal-50'
                    }`}
                  >
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                      isBlank ? 'bg-slate-100 text-slate-500 group-hover:bg-slate-200' : 'bg-teal-100 text-teal-600 group-hover:bg-teal-200'
                    }`}>
                      <Icon className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{tmpl.label}</h3>
                      <p className="text-xs text-slate-500 mt-1">{tmpl.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-center text-xs text-slate-400 mt-6">
            כל התבניות ניתנות לעריכה מלאה. הנתונים מולאו אוטומטית מטופס העסק — שינויים בדף הנחיתה אינם משפיעים על פרטי העסק.
          </p>
        </div>
      </div>
    </div>
  );
}