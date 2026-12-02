import React, { useState } from 'react';
import { Upload, Loader2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ArticleImage from './ArticleImage';
import {compressArticleImage} from './editor/articleImport';

export default function ImageUploadField({ label, value, onChange, multiple = false, hint, onBusyChange }) {
  const [uploading, setUploading] = useState(false);
  const [error,setError] = useState('');
  const uris = multiple ? value || [] : value ? [value] : [];

  const upload = async (list) => {
    const files = Array.from(list || []);
    if (!files.length) return;
    setUploading(true); onBusyChange?.(true); setError('');
    const uploaded = [];
    for (const file of (multiple?files.slice(0,20-uris.length):files.slice(0,1))) {
      try {
        if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type) || file.size > 10*1024*1024) throw new Error('יש לבחור תמונה תקינה עד 10MB');
        const res = await base44.integrations.Core.UploadPublicFile({ file: await compressArticleImage(file) });
        if(!res.file_url)throw Error('לא התקבלה כתובת תמונה');uploaded.push(res.file_url);
      } catch (e) { setError(e.message || 'העלאת התמונה נכשלה'); }
    }
    if (uploaded.length) onChange(multiple ? [...uris, ...uploaded] : uploaded[0]);
    setUploading(false);onBusyChange?.(false);

  };

  const remove = (uri) => {
    if (multiple) onChange(uris.filter((u) => u !== uri));
    else onChange('');
  };

  return (
    <div>
      {label && <label className="block font-bold text-slate-700 text-sm mb-1.5">{label}</label>}
      <label onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!uploading)upload(e.dataTransfer.files);}} className="flex items-center justify-center gap-2 border-2 border-dashed border-teal-200 bg-teal-50/40 hover:bg-teal-50 rounded-xl p-4 cursor-pointer text-sm text-teal-700 font-bold transition-colors">
        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        {uploading ? 'מעלה תמונה...' : multiple ? 'הוספת תמונות' : 'גררו תמונה לכאן או בחרו קובץ'}
        <input type="file" accept="image/*" multiple={multiple} onChange={e=>{upload(e.target.files);e.target.value='';}} className="hidden" disabled={uploading} />
      </label>
      {error && <p role="alert" className="text-sm text-red-700 mt-2">{error}</p>}
      {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
      {uris.length > 0 && (
        <div className={multiple?'grid grid-cols-3 gap-2 mt-2':'mt-3'}>
          {uris.map((uri) => (
            <div key={uri} className="relative group rounded-lg overflow-hidden border border-slate-200">
              <ArticleImage uri={uri} alt="" className={multiple?"w-full h-20 object-cover":"w-full aspect-video max-h-64 object-cover"} />
              <button
                type="button"
                disabled={uploading} onClick={() => remove(uri)}
                className="absolute top-1 left-1 w-6 h-6 rounded-full bg-white/90 text-red-600 flex items-center justify-center shadow"
                aria-label="הסרת תמונה"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}