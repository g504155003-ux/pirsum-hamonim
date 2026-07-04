import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Camera, Loader2, Trash2 } from 'lucide-react';

export default function EditableImage({ src, isEditing, onChange, className = '', alt = '', onRemove = null, showRemove = false }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onChange(file_url);
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  if (isEditing) {
    return (
      <div className={`relative group ${className}`}>
        <label className="absolute inset-0 cursor-pointer z-10">
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
        </label>
        {src ? (
          <img src={src} alt={alt} className="w-full h-auto object-contain" />
        ) : (
          <div className="w-full min-h-[120px] bg-slate-100 flex items-center justify-center border-2 border-dashed border-slate-300">
            <Camera className="w-6 h-6 text-slate-400" />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          {uploading ? <Loader2 className="w-5 h-5 animate-spin text-white" /> : <Camera className="w-5 h-5 text-white" />}
        </div>
        {showRemove && src && onRemove && (
          <button
            onClick={onRemove}
            className="absolute top-1 left-1 z-20 bg-red-500 hover:bg-red-600 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  return src ? <img src={src} alt={alt} className={`w-full h-auto object-contain ${className}`} /> : null;
}