import React from 'react';
import { GripVertical, ChevronUp, ChevronDown, Copy, Trash2 } from 'lucide-react';

const LABELS = {
  header: 'כותרת עליונה', heading: 'כותרת', text: 'טקסט', image: 'תמונה',
  button: 'כפתור', columns: 'עמודות', divider: 'קו מפריד', spacer: 'רווח',
  social: 'לינקים חברתיים', footer: 'כותרת תחתונה',
};

export default function BlockShell({ block, index, total, isSelected, onSelect, onDuplicate, onDelete, onMoveUp, onMoveDown, dragHandleProps, children }) {
  const label = LABELS[block.type] || block.type;
  return (
    <div
      className={`relative group transition-all ${isSelected ? 'ring-2 ring-teal-500 ring-inset' : 'hover:ring-2 hover:ring-teal-300 hover:ring-inset'}`}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
    >
      <div className={`absolute top-0 left-0 z-40 flex items-center gap-0.5 max-md:[&_button]:min-h-[36px] max-md:[&_button]:min-w-[36px] max-md:[&_button]:flex max-md:[&_button]:items-center max-md:[&_button]:justify-center bg-slate-900 text-white px-1 py-0.5 rounded-br-lg group-hover:opacity-100 transition-opacity shadow-lg ${isSelected ? 'opacity-100' : 'opacity-0 max-md:pointer-events-none'}`}>
        <button {...dragHandleProps} className="cursor-grab active:cursor-grabbing px-1.5 py-1 hover:bg-slate-700 rounded" title="גרור">
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="text-xs px-1 text-slate-300">{label}</span>
        <div className="w-px h-4 bg-slate-700 mx-0.5" />
        <button onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={index === 0} className="hover:bg-slate-700 rounded p-1 disabled:opacity-30" title="הזז למעלה">
          <ChevronUp className="w-4 h-4" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={index === total - 1} className="hover:bg-slate-700 rounded p-1 disabled:opacity-30" title="הזז למטה">
          <ChevronDown className="w-4 h-4" />
        </button>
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