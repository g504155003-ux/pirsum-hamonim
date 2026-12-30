import React from 'react';
import { Video } from 'lucide-react';
import EditableText from './EditableText';

// מציג את הסרטון שהועלה לעסק. אין סרטון: בעורך מוצגת הנחיה, ולגולשים לא מוצג דבר.
export default function VideoBlockView({ block, business, isEditing, onUpdate, containerClass, ff, fs }) {
  const { props: p, style: s } = block;
  const videoUrl = business?.business_video_url;
  if (!videoUrl && !isEditing) return null;

  return (
    <div className={containerClass} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="w-full max-w-4xl mx-auto">
        {(p.title || isEditing) && (
          <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate?.({ title: v })} as="h2" className="font-bold mb-6 empty:before:content-[attr(data-placeholder)] empty:before:opacity-50" style={{ fontSize: fs(s, 1.8) }} placeholder="כותרת לסרטון (לא חובה)" />
        )}
        {videoUrl ? (
          <video
            src={videoUrl}
            controls
            preload="metadata"
            playsInline
            aria-label={`סרטון של ${business?.name || 'העסק'}`}
            className="block mx-auto max-w-full max-h-[max(70vh,480px)] rounded-2xl bg-slate-900"
          />
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-600 py-12 px-4 flex flex-col items-center gap-3 text-center">
            <Video className="w-10 h-10 text-slate-400" />
            <p className="text-sm">עדיין לא הועלה סרטון לעסק. אפשר להעלות אותו בעריכת פרטי העסק, והוא יופיע כאן.</p>
          </div>
        )}
      </div>
    </div>
  );
}
