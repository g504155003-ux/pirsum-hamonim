import React from 'react';
import { FileWarning, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LegacyEmailViewer({ html, onConvert, onConvertAuto }) {
  return (
    <div className="flex flex-col h-full bg-slate-100" dir="rtl">
      <div className="max-w-[640px] mx-auto w-full py-6 px-3 flex flex-col gap-4 flex-1 min-h-0">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <FileWarning className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-amber-800 text-sm">מייל זה נוצר בעורך הישן (GrapesJS)</p>
            <p className="text-amber-700 text-xs mt-1">הוא מוצג לתצוגה בלבד. כדי לערוך אותו בעורך הבלוקים החדש, ניתן להמיר אותו אוטומטית לבלוקים (מומלץ לבדוק ולתקן לאחר ההמרה) או להתחיל מחדש.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={onConvertAuto} className="gap-2 bg-teal-600 hover:bg-teal-700 text-white" size="sm">
                <Sparkles className="w-4 h-4" /> המר אוטומטית לבלוקים
              </Button>
              <Button onClick={onConvert} variant="outline" size="sm">התחל מחדש (ריק)</Button>
            </div>
          </div>
        </div>
        <div className="flex-1 min-h-0 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <iframe title="legacy-email" srcDoc={html || ''} className="w-full h-full" style={{ direction: 'rtl', border: 0 }} />
        </div>
      </div>
    </div>
  );
}