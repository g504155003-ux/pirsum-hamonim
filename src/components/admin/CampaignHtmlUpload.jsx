import React, { useRef, useState } from 'react';
import { Loader2, FileUp, FileCheck, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { importCampaignHtml } from '@/lib/campaignHtmlImport';

export default function CampaignHtmlUpload({ active, hasText, onImported, onRemove }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (hasText && !confirm('הקובץ יחליף את התוכן הקיים של המייל. להמשיך?')) return;
    setBusy(true);
    setError('');
    try {
      const result = await importCampaignHtml(file);
      setInfo({ name: file.name, imageCount: result.imageCount, warnings: result.warnings });
      onImported(result);
    } catch (err) {
      setError(err.message || 'טעינת הקובץ נכשלה');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = () => {
    if (!confirm('להסיר את הקובץ המעוצב ולחזור לכתיבת טקסט?')) return;
    setInfo(null);
    onRemove();
  };

  return (
    <div className={`border rounded-lg p-3 mb-2 ${active ? 'border-teal-200 bg-teal-50' : 'border-dashed border-slate-300 bg-slate-50'}`}>
      <input ref={inputRef} type="file" accept=".html,.htm,text/html" className="hidden" onChange={handleFile} />
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-slate-700">
          {active ? <FileCheck className="w-4 h-4 text-teal-600" /> : <FileUp className="w-4 h-4 text-slate-400" />}
          <span>
            {active
              ? `המייל יישלח בעיצוב של הקובץ${info ? `: ${info.name}` : ''}`
              : 'יש לך מייל מעוצב מוכן? אפשר להעלות אותו כקובץ HTML'}
          </span>
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()} className="text-xs">
            {busy ? <Loader2 className="w-3 h-3 ml-1 animate-spin" /> : <FileUp className="w-3 h-3 ml-1" />}
            {busy ? 'טוען את הקובץ...' : active ? 'החלפת קובץ' : 'העלאת קובץ מעוצב'}
          </Button>
          {active && (
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={handleRemove} className="text-xs text-red-500">
              <X className="w-3 h-3 ml-1" /> הסרה
            </Button>
          )}
        </div>
      </div>
      {active && info?.imageCount > 0 && <p className="text-xs text-slate-500 mt-2">תמונות שהועלו לאתר: {info.imageCount}</p>}
      {(error ? [error] : active && info ? info.warnings : []).map((text) => (
        <p key={text} className="flex items-center gap-1 text-xs text-red-600 mt-2"><AlertCircle className="w-3 h-3" />{text}</p>
      ))}
    </div>
  );
}
