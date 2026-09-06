import React from 'react';
import { Bold, Italic, Underline, Heading2 } from 'lucide-react';

const ACTIONS = [
  { key: 'bold', label: 'הדגשה', icon: Bold, tag: 'strong' },
  { key: 'italic', label: 'נטוי', icon: Italic, tag: 'em' },
  { key: 'underline', label: 'קו תחתון', icon: Underline, tag: 'u' },
  { key: 'heading', label: 'כותרת', icon: Heading2, tag: 'h2' },
];

export default function CampaignFormatToolbar({ textareaRef, value, onChange }) {
  const applyTag = (tag) => {
    const el = textareaRef?.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const open = `<${tag}>`;
    const close = `</${tag}>`;
    onChange(value.slice(0, start) + open + selected + close + value.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + open.length, start + open.length + selected.length);
    });
  };

  return (
    <div className="flex items-center gap-1 mb-1.5 border border-slate-200 rounded-t-md bg-slate-50 px-1.5 py-1">
      {ACTIONS.map(({ key, label, icon: Icon, tag }) => (
        <button
          key={key}
          type="button"
          title={label}
          onClick={() => applyTag(tag)}
          className="p-1.5 rounded text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors"
        >
          <Icon className="w-4 h-4" />
        </button>
      ))}
    </div>
  );
}