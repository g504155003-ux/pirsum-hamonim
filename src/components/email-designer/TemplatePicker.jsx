import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EMAIL_TEMPLATES, BLANK_EMAIL } from './emailTemplates';
import { FileText, Mail } from 'lucide-react';

export default function TemplatePicker({ open, onPick, onClose }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">התחל מייל חדש</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500 text-right mb-4">בחר תבנית מוכנה או התחל ממייל ריק.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto">
          <button
            onClick={() => onPick({ template: null, html: BLANK_EMAIL, subject: '' })}
            className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-500 hover:bg-teal-50 transition-colors text-slate-600 hover:text-teal-700"
          >
            <FileText className="w-8 h-8" />
            <span className="font-bold">מייל ריק</span>
            <span className="text-xs">התחל מאפס</span>
          </button>
          {EMAIL_TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => onPick({ template: t, html: t.html, subject: t.subject })}
              className="text-right p-4 rounded-xl border-2 border-slate-200 hover:border-teal-500 hover:bg-teal-50 transition-colors flex flex-col gap-2"
            >
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-teal-600" />
                <span className="font-bold text-slate-900">{t.name}</span>
              </div>
              <div
                className="bg-slate-50 rounded-lg p-2 overflow-hidden border border-slate-100"
                dir="rtl"
                dangerouslySetInnerHTML={{ __html: t.html }}
                style={{ maxHeight: '120px', pointerEvents: 'none' }}
              />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}