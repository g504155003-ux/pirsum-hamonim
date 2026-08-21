import React from 'react';
import { FileText, Mail, Sparkles } from 'lucide-react';
import { EMAIL_TEMPLATES } from './emailTemplates';

export default function TemplatePicker({ gmailEmail, onPick, onBlank }) {
  return (
    <div className="max-w-5xl mx-auto p-6" dir="rtl">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">מעצב מיילים</h1>
          <p className="text-sm text-slate-500 mt-1">בחר תבנית מוכנה או התחל ממייל ריק — העריכה תתבצע בעורך הבלוקים החדש.</p>
        </div>
        {gmailEmail && (
          <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-1.5 rounded-full">
            <Mail className="w-4 h-4" /> <span dir="ltr">{gmailEmail}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          onClick={onBlank}
          className="group flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-slate-300 hover:border-teal-500 hover:bg-teal-50 transition-colors text-slate-600 hover:text-teal-700 min-h-[230px]"
        >
          <div className="w-14 h-14 rounded-full bg-slate-100 group-hover:bg-teal-100 flex items-center justify-center transition-colors">
            <FileText className="w-7 h-7" />
          </div>
          <span className="font-bold">מייל ריק</span>
          <span className="text-xs">התחל מאפס בעורך הבלוקים</span>
        </button>

        {EMAIL_TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => onPick({ template: t, html: t.html, subject: t.subject })}
            className="group text-right p-3 rounded-2xl border-2 border-slate-200 hover:border-teal-500 hover:shadow-md transition-all flex flex-col gap-2 bg-white"
          >
            <div className="flex items-center gap-2 px-1 pt-1">
              <Mail className="w-4 h-4 text-teal-600 flex-shrink-0" />
              <span className="font-bold text-slate-900 text-sm truncate">{t.name}</span>
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-100 bg-slate-50" style={{ height: 170 }}>
              <iframe
                title={t.name}
                srcDoc={t.html}
                className="pointer-events-none"
                style={{ width: 600, height: 400, transform: 'scale(0.5)', transformOrigin: 'top right', border: 0 }}
              />
            </div>
            <div className="flex items-center justify-end gap-1 text-xs text-teal-600 font-semibold px-1 pb-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Sparkles className="w-3.5 h-3.5" /> התחל עם תבנית זו
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}