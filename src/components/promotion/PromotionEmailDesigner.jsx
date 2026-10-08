import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Save, RotateCcw, Wand2 } from 'lucide-react';
import EmailBlockEditor from '@/components/email-editor/EmailBlockEditor';
import { parseDesign } from '@/lib/emailBlocks';
import { getDefaultDesignBlocks } from '@/lib/promotionEmailTemplates';
import { useBusinessEmailDesigns } from '@/hooks/useBusinessEmailDesigns';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { toast } from 'sonner';

export default function PromotionEmailDesigner({ open, onClose, business, emailType = 'promotion', linkUrlOverride = null, ownerEmail, onSaved }) {
  const { byType, saveDesign, deleteDesign } = useBusinessEmailDesigns(business?.id);
  const editorRef = useRef(null);
  const [initialBlocks, setInitialBlocks] = useState([]);
  const [ready, setReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  // מפתח לרימאונט נקי של העורך בכל פתיחה / שחזור מקור
  const [editorKey, setEditorKey] = useState(0);

  const savedDesign = byType[emailType];

  // בכל פתיחה — טוען עיצוב שמור או זורע ברירת מחדל, ומרענן את העורך.
  useEffect(() => {
    if (!open || !business?.id) return;
    const businessUrl = linkUrlOverride || `${window.location.origin}${createBusinessUrl(business.id, business.name)}`;
    let blocks;
    if (savedDesign?.design_json) {
      const parsed = parseDesign(savedDesign.design_json);
      blocks = parsed?.blocks?.length ? parsed.blocks : getDefaultDesignBlocks(emailType, business, businessUrl);
    } else {
      blocks = getDefaultDesignBlocks(emailType, business, businessUrl);
    }
    setInitialBlocks(blocks);
    setReady(true);
    setEditorKey((k) => k + 1);
  }, [open, business?.id, emailType, savedDesign?.id]);

  if (!business || !ownerEmail) return null;

  const handleSave = async () => {
    if (!editorRef.current) return;
    setIsSaving(true);
    try {
      const designJson = editorRef.current.getDesignJson();
      const html = editorRef.current.getHtml();
      await saveDesign({ emailType, designJson, htmlContent: html, ownerEmail });
      toast.success('העיצוב נשמר בהצלחה! המיילים הבאים ישתמשו בעיצוב החדש');
      onSaved?.();
    } catch (err) {
      console.error('Failed to save email design:', err);
      toast.error('שגיאה בשמירת העיצוב');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestoreConfirm = async () => {
    setShowRestoreConfirm(false);
    try {
      await deleteDesign(emailType);
      const businessUrl = linkUrlOverride || `${window.location.origin}${createBusinessUrl(business.id, business.name)}`;
      setInitialBlocks(getDefaultDesignBlocks(emailType, business, businessUrl));
      setEditorKey((k) => k + 1);
      toast.success('העיצוב שוחזר למקור');
      onSaved?.();
    } catch (err) {
      console.error('Failed to restore original design:', err);
      toast.error('שגיאה בשחזור העיצוב');
    }
  };

  const titleText = emailType === 'recommendation' ? 'עיצוב מייל בקשת המלצה' : 'עיצוב מייל פרסומי';

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => { if (!o) onClose?.(); }}>
        <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
          <DialogHeader className="px-5 py-4 border-b border-slate-100 flex-row items-center justify-between space-y-0">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Wand2 className="w-5 h-5 text-teal-600" />
              {titleText}
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRestoreConfirm(true)}
                disabled={!savedDesign}
                className="gap-2 text-slate-600 border-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                שחזר עיצוב מקור
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="gap-2 bg-teal-600 hover:bg-teal-700"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSaving ? 'שומר...' : 'שמור עיצוב'}
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-hidden">
            {ready ? (
              <EmailBlockEditor
                key={editorKey}
                ref={editorRef}
                initialBlocks={initialBlocks}
                onAutoSave={() => {}}
              />
            ) : (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showRestoreConfirm} onOpenChange={setShowRestoreConfirm}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>שחזור עיצוב מקור</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>פעולה זו תמחק את העיצוב המותאם שלך עבור {emailType === 'recommendation' ? 'מייל בקשת ההמלצה' : 'המייל הפרסומי'} ותשיב את תבנית המייל לעיצוב המקורי הקיים כיום.</p>
              <p className="font-semibold text-slate-700">השינוי יחול על שליחות המיילים הבאות — לא ניתן לבטל אותו לאחר האישור.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRestoreConfirm}
              className="bg-slate-900 hover:bg-slate-800"
            >
              אישור ושחזור
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}