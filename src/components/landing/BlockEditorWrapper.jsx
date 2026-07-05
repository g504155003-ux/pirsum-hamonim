import React from 'react';
import { GripVertical, ChevronUp, ChevronDown, Copy, Trash2, SplitSquareHorizontal } from 'lucide-react';

export default function BlockEditorWrapper({ block, index, total, isSelected, onSelect, onDuplicate, onDelete, onMoveUp, onMoveDown, onSplit, canSplit, dragHandleProps, children }) {
  const blockTypeLabel = {
    hero: 'כותרת', text: 'טקסט', image: 'תמונה', gallery: 'גלריה',
    features: 'יתרונות', cta: 'קריאה לפעולה', contact: 'פרטי קשר', spacer: 'מפריד',
    recommendations: 'המלצות', icon: 'אייקון',
  }[block.type] || block.type;

  return (
    <div
      className={`relative transition-all border-2 ${
        isSelected
          ? 'border-teal-500 border-solid shadow-[0_0_0_3px_rgba(13,148,136,0.15)]'
          : 'border-transparent hover:border-teal-300 hover:border-dashed'
      }`}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
    >
      {/* Persistent label badge when selected */}
      {isSelected && (
        <div className="absolute -top-px right-0 z-40 bg-teal-500 text-white px-2.5 py-0.5 rounded-bl-lg text-xs font-bold shadow-md">
          {blockTypeLabel} · נבחר
        </div>
      )}
      {/* Floating toolbar */}
      <div className="absolute top-0 left-0 z-50 flex items-center gap-0.5 bg-slate-900 text-white px-1 py-0.5 rounded-br-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
        <button {...dragHandleProps} className="cursor-grab active:cursor-grabbing px-1.5 py-1 hover:bg-slate-700 rounded" title="גרור">
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="text-xs px-1 text-slate-300">{blockTypeLabel}</span>
        <div className="w-px h-4 bg-slate-700 mx-0.5" />
        <button onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={index === 0} className="hover:bg-slate-700 rounded p-1 disabled:opacity-30" title="הזז למעלה">
          <ChevronUp className="w-4 h-4" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={index === total - 1} className="hover:bg-slate-700 rounded p-1 disabled:opacity-30" title="הזז למטה">
          <ChevronDown className="w-4 h-4" />
        </button>
        {canSplit && (
          <button onClick={(e) => { e.stopPropagation(); onSplit(); }} className="hover:bg-teal-600 rounded p-1" title="פצל לשני מקטעים">
            <SplitSquareHorizontal className="w-4 h-4" />
          </button>
        )}
        <button onClick={(e) => { e.stopPropagation(); onDuplicate(); }} className="hover:bg-slate-700 rounded p-1" title="שכפל">
          <Copy className="w-4 h-4" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="hover:bg-red-600 rounded p-1" title="מחק">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  );
}