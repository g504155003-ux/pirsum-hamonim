import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Upload, Link as LinkIcon } from 'lucide-react';

export default function ImageField({ value, onChange }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState(value || '');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadFile({ file });
      const url = res?.file_url || '';
      setUrlInput(url);
      onChange(url);
    } catch {
      /* ignore */
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative">
          <img src={value} alt="" className="w-full rounded-lg border border-slate-200" />
          <button onClick={() => { onChange(''); setUrlInput(''); }} className="absolute top-2 left-2 bg-slate-900/80 text-white text-xs px-2 py-1 rounded">הסר</button>
        </div>
      ) : (
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="w-full flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-500 hover:bg-teal-50 text-slate-500 transition-colors"
        >
          {uploading ? <Loader2 className="w-6 h-6 animate-spin text-teal-600" /> : <Upload className="w-6 h-6" />}
          <span className="text-sm font-semibold">{uploading ? 'מעלה...' : 'העלה תמונה'}</span>
        </button>
      )}
      <div className="flex items-center gap-2">
        <LinkIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="או הדבק כתובת URL"
          onBlur={() => { if (urlInput && urlInput !== value) onChange(urlInput.trim()); }}
          className="flex-1 text-sm border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-400"
          dir="ltr"
        />
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}