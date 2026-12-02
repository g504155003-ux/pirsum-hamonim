import React, { useState } from 'react';
import { Upload, Loader2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ArticleImage from './ArticleImage';

export default function ImageUploadField({ label, value, onChange, multiple = false, hint }) {
  const [uploading, setUploading] = useState(false);
  const uris = multiple ? value || [] : value ? [value] : [];

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    const uploaded = [];
    for (const file of files) {
      try {
        const res = await base44.integrations.Core.UploadPrivateFile({ file });
        uploaded.push(res.file_uri);
      } catch (_) {
        // דילוג על קובץ שנכשל
      }
    }
    if (uploaded.length) onChange(multiple ? [...uris, ...uploaded] : uploaded[0]);
    setUploading(false);
    event.target.value = '';
  };

  const remove = (uri) => {
    if (multiple) onChange(uris.filter((u) => u !== uri));
    else onChange('');
  };

  return (
    <div>
      {label && <label className="block font-bold text-slate-700 text-sm mb-1.5">{label}</label>}
      <label className="flex items-center justify-center gap-2 border-2 border-dashed border-teal-200 bg-teal-50/40 hover:bg-teal-50 rounded-xl p-4 cursor-pointer text-sm text-teal-700 font-bold transition-colors">
        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        {uploading ? 'מעלה תמונה...' : multiple ? 'הוספת תמונות' : 'העלאת תמונה'}
        <input type="file" accept="image/*" multiple={multiple} onChange={handleFiles} className="hidden" disabled={uploading} />
      </label>
      {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
      {uris.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-2">
          {uris.map((uri) => (
            <div key={uri} className="relative group rounded-lg overflow-hidden border border-slate-200">
              <ArticleImage uri={uri} alt="" className="w-full h-20 object-cover" />
              <button
                type="button"
                onClick={() => remove(uri)}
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