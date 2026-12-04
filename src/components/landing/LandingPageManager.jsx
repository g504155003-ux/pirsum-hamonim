import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Loader2, X, Plus, Edit, Power, Trash2, Download, FileText, Link2, Info, Pencil, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { usePageMode } from '@/components/ui/page-dialog';
import TemplatePickerModal from './TemplatePickerModal';
import { createLandingPageFullUrl, createLandingPageSlug } from '@/lib/landingPageSlug';

export default function LandingPageManager({ business, open, onClose }) {
  const asPage = usePageMode();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const { data: landingPages = [], isLoading } = useQuery({
    queryKey: ['landing-pages', business?.id],
    queryFn: async () => {
      if (!business?.id) return [];
      return await base44.entities.LandingPage.filter({ business_id: business.id }, '-created_date', 50);
    },
    enabled: !!business?.id && open,
  });

  const hasLegacyConfig = !isLoading && landingPages.length === 0 && business?.landing_page_config;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['landing-pages', business?.id] });
    queryClient.invalidateQueries({ queryKey: ['active-landing-page', business?.id] });
  };

  const handleActivate = async (landingPageId) => {
    try {
      await base44.entities.LandingPage.updateMany({ business_id: business.id }, { $set: { is_active: false } });
      await base44.entities.LandingPage.update(landingPageId, { is_active: true });
      invalidate();
      toast.success('דף הנחיתה הופעל ומוצג לגולשים');
    } catch (err) {
      toast.error('שגיאה בהפעלת דף הנחיתה');
    }
  };

  const handleDeactivate = async (landingPageId) => {
    try {
      await base44.entities.LandingPage.update(landingPageId, { is_active: false });
      invalidate();
      toast.success('דף הנחיתה כובה');
    } catch (err) {
      toast.error('שגיאה בכיבוי דף הנחיתה');
    }
  };

  const handleDelete = async (landingPageId) => {
    try {
      await base44.entities.LandingPage.delete(landingPageId);
      invalidate();
      toast.success('דף הנחיתה נמחק');
    } catch (err) {
      toast.error('שגיאה במחיקה');
    }
  };

  const handleImportLegacy = async () => {
    try {
      const record = await base44.entities.LandingPage.create({
        business_id: business.id,
        owner_email: business.owner_email || '',
        name: 'דף קיים (מיובא)',
        config: business.landing_page_config,
        is_active: business.is_landing_page_active || false,
        template_source: null,
      });
      await base44.entities.LandingPage.update(record.id, { slug: createLandingPageSlug('דף קיים (מיובא)', record.id) });
      invalidate();
      toast.success('הדף הקיים יובא בהצלחה');
    } catch (err) {
      toast.error('שגיאה בייבוא הדף');
    }
  };

  const handleRename = async (landingPageId) => {
    const name = renameValue.trim();
    if (!name) { setRenamingId(null); return; }
    try {
      await base44.entities.LandingPage.update(landingPageId, { name });
      invalidate();
      toast.success('שם דף הנחיתה עודכן');
    } catch (err) {
      toast.error('שגיאה בעדכון השם');
    }
    setRenamingId(null);
  };

  const handleEdit = (landingPageId) => {
    onClose();
    navigate(`/LandingPageEditor/${business.id}/${landingPageId}`);
  };

  const handleCreated = (landingPageId) => {
    setShowTemplatePicker(false);
    onClose();
    navigate(`/LandingPageEditor/${business.id}/${landingPageId}`);
  };

  if (!open) return null;

  return (
    <>
      <div className={asPage ? "" : "fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"} onClick={asPage ? undefined : onClose}>
        <div className={asPage ? "bg-white rounded-2xl border border-slate-100 max-w-2xl w-full mx-auto" : "bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"} onClick={(e) => e.stopPropagation()} dir="rtl">
          <div className={`${asPage ? "rounded-t-2xl" : "sticky top-0"} bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10`}>
            <div>
              <h2 className="text-xl font-bold text-slate-900">דפי נחיתה</h2>
              <p className="text-sm text-slate-500 mt-0.5">{business?.name} — נהלו דפי נחיתה מרובים</p>
            </div>
            {!asPage && <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>}
          </div>

          <div className="p-6">
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-5">
              <p className="text-sm text-slate-700 leading-relaxed">
                <span className="font-bold text-teal-700">איך זה עובד?</span> ניתן ליצור כמה דפי נחיתה שתרצו לעסק — למשל גרסאות שונות לעונות או קמפיינים שונים. עם זאת, <span className="font-bold">רק דף אחד יכול להיות מוצג כדף העסק הרשמי</span> בתוך האתר לגולשים.
              </p>
              <p className="text-sm text-slate-600 leading-relaxed mt-2">
                כדי להפוך דף נחיתה לדף העסק המוצג באתר, לחצו על כפתור ההפעלה <Power className="w-3.5 h-3.5 inline text-teal-600" /> ליד הדף הרצוי. הפעלת דף חדש תכבה אוטומטית את הדף הקודם שהיה פעיל.
              </p>
            </div>

            <div className="flex justify-end mb-4">
              <Button onClick={() => setShowTemplatePicker(true)} className="bg-teal-600 hover:bg-teal-700 text-white">
                <Plus className="w-4 h-4 ml-1" /> דף נחיתה חדש
              </Button>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
            ) : landingPages.length === 0 ? (
              <div className="text-center py-12">
                {hasLegacyConfig ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
                    <FileText className="w-10 h-10 mx-auto mb-3 text-amber-500" />
                    <p className="font-bold text-slate-700 mb-1">נמצא דף נחיתה קיים</p>
                    <p className="text-sm text-slate-500 mb-4">יש לכם דף נחיתה ישן. ייבאו אותו למערכת החדשה כדי לנהל אותו כאן.</p>
                    <Button onClick={handleImportLegacy} variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-100">
                      <Download className="w-4 h-4 ml-1" /> ייבא דף קיים
                    </Button>
                  </div>
                ) : (
                  <>
                    <p className="text-slate-400 mb-2">אין עדיין דפי נחיתה</p>
                    <p className="text-sm text-slate-500">צרו דף נחיתה חדש מתבנית מוכנה או מדף ריק</p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {landingPages.map((page) => (
                  <div key={page.id} className={`border-2 rounded-xl p-4 transition-colors ${page.is_active ? 'border-teal-400 bg-teal-50/50' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {renamingId === page.id ? (
                            <>
                              <Input
                                autoFocus
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleRename(page.id);
                                  if (e.key === 'Escape') setRenamingId(null);
                                }}
                                className="h-8 text-sm font-bold max-w-[220px]"
                              />
                              <Button size="sm" variant="ghost" onClick={() => handleRename(page.id)} className="text-teal-600 hover:bg-teal-50 h-8 px-2">
                                <Check className="w-4 h-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <h3 className="font-bold text-slate-900 truncate">{page.name || 'דף נחיתה'}</h3>
                              <button
                                onClick={() => { setRenamingId(page.id); setRenameValue(page.name || 'דף נחיתה'); }}
                                className="text-slate-400 hover:text-teal-600 flex-shrink-0"
                                title="שנה שם"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {page.is_active && (
                            <span className="bg-teal-100 text-teal-700 text-xs font-bold px-2 py-0.5 rounded-full">פעיל</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          {page.template_source ? `תבנית: ${page.template_source}` : 'מותאם אישית'}
                          {page.created_date && ` · נוצר ${new Date(page.created_date).toLocaleDateString('he-IL')}`}
                        </p>
                      </div>
                      <TooltipProvider delayDuration={200}>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const url = createLandingPageFullUrl(business, page.name, page.id);
                                  navigator.clipboard.writeText(url);
                                  toast.success('הקישור הייחודי הועתק ללוח');
                                }}
                                className="text-teal-600 hover:bg-teal-50"
                              >
                                <Link2 className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">העתק קישור ייחודי (ללא כותרת האתר)</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={() => handleEdit(page.id)} className="text-slate-600 hover:bg-slate-100">
                                <Edit className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">ערוך את דף הנחיתה</TooltipContent>
                          </Tooltip>
                          {page.is_active ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="sm" onClick={() => handleDeactivate(page.id)} className="text-orange-600 hover:bg-orange-50">
                                  <Power className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="bottom">כבה את דף הנחיתה (לא יוצג לגולשים)</TooltipContent>
                            </Tooltip>
                          ) : (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="sm" onClick={() => handleActivate(page.id)} className="text-teal-600 hover:bg-teal-50">
                                  <Power className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="bottom">הפעל את דף הנחיתה (יוצג לגולשים)</TooltipContent>
                            </Tooltip>
                          )}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">מחק את דף הנחיתה לצמיתות</TooltipContent>
                              </Tooltip>
                            </AlertDialogTrigger>
                            <AlertDialogContent dir="rtl">
                              <AlertDialogHeader>
                                <AlertDialogTitle>מחיקת דף נחיתה</AlertDialogTitle>
                                <AlertDialogDescription>
                                  האם למחוק את "{page.name}"? פעולה זו אינה הפיכה.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(page.id)} className="bg-red-600 hover:bg-red-700">מחק</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TooltipProvider>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-center text-xs text-slate-400 mt-6">
              רק דף אחד יכול להיות פעיל בכל עת. הדף הפעיל מוצג לגולשים בדף העסק.
            </p>
          </div>
        </div>
      </div>

      {showTemplatePicker && (
        <TemplatePickerModal
          business={business}
          onCreated={handleCreated}
          onClose={() => setShowTemplatePicker(false)}
        />
      )}
    </>
  );
}