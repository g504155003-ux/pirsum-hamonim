import React from 'react';
import { SETTINGS_SCHEMA, SOCIAL, SOCIAL_OPTIONS, resizeColumnsItems } from '@/lib/emailBlocks';
import ImageField from './ImageField';

const TEXT = { right: 'ימין', center: 'מרכז', left: 'שמאל' };
const PADDING_LABEL = { none: 'ללא', small: 'קטן', medium: 'בינוני', large: 'גדול' };
const parseOpt = (val, options) => (typeof options[0] === 'number' ? Number(val) : val);
const optLabel = (o, key) => (key === 'align' ? TEXT[o] || o : key === 'padding' ? PADDING_LABEL[o] || o : String(o));

function Field({ setting, value, onChange }) {
  const { type, key, label, options, min, max, step, unit } = setting;
  if (type === 'color') {
    return (
      <div>
        <label className="text-xs font-semibold text-slate-600 block mb-1">{label}</label>
        <div className="flex items-center gap-2">
          <input type="color" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} className="w-9 h-9 rounded cursor-pointer border border-slate-200" />
          <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} dir="ltr" className="flex-1 text-sm border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-400" />
        </div>
      </div>
    );
  }
  if (type === 'text' || type === 'url') {
    return (
      <div>
        <label className="text-xs font-semibold text-slate-600 block mb-1">{label}</label>
        <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} dir={type === 'url' ? 'ltr' : 'rtl'} placeholder={type === 'url' ? 'https://' : ''} className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 outline-none focus:border-teal-400" />
      </div>
    );
  }
  if (type === 'textarea') {
    return (
      <div>
        <label className="text-xs font-semibold text-slate-600 block mb-1">{label}</label>
        <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} rows={4} dir="rtl" className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 outline-none focus:border-teal-400 resize-y" />
      </div>
    );
  }
  if (type === 'range') {
    return (
      <div>
        <label className="text-xs font-semibold text-slate-600 flex items-center justify-between mb-1">
          <span>{label}</span>
          <span className="text-teal-600 font-bold" dir="ltr">{value}{unit}</span>
        </label>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-teal-600" />
      </div>
    );
  }
  if (type === 'select') {
    return (
      <div>
        <label className="text-xs font-semibold text-slate-600 block mb-1">{label}</label>
        <select value={value} onChange={(e) => onChange(parseOpt(e.target.value, options))} className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 outline-none focus:border-teal-400 bg-white">
          {options.map((o) => <option key={String(o)} value={o}>{optLabel(o, key)}</option>)}
        </select>
      </div>
    );
  }
  if (type === 'toggle') {
    return (
      <label className="flex items-center justify-between cursor-pointer">
        <span className="text-xs font-semibold text-slate-600">{label}</span>
        <button onClick={() => onChange(!value)} className={`relative w-10 h-6 rounded-full transition-colors ${value ? 'bg-teal-600' : 'bg-slate-300'}`}>
          <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${value ? 'right-0.5' : 'right-[18px]'}`} />
        </button>
      </label>
    );
  }
  if (type === 'image') {
    return (
      <div>
        <label className="text-xs font-semibold text-slate-600 block mb-1">{label}</label>
        <ImageField value={value} onChange={onChange} />
      </div>
    );
  }
  return null;
}

function SocialEditor({ block, onPatch }) {
  const links = block.props.links || [];
  const update = (i, patch) => onPatch({ props: { links: links.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) } });
  const add = () => onPatch({ props: { links: [...links, { platform: 'website', url: '' }] } });
  const remove = (i) => onPatch({ props: { links: links.filter((_, idx) => idx !== i) } });
  return (
    <div className="space-y-3">
      {links.map((l, i) => (
        <div key={i} className="flex items-center gap-2">
          <select value={l.platform} onChange={(e) => update(i, { platform: e.target.value })} className="text-xs border border-slate-200 rounded px-1.5 py-1 bg-white">
            {SOCIAL_OPTIONS.map((p) => <option key={p} value={p}>{SOCIAL[p].emoji} {SOCIAL[p].label}</option>)}
          </select>
          <input value={l.url} onChange={(e) => update(i, { url: e.target.value })} placeholder="כתובת URL" dir="ltr" className="flex-1 text-sm border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-400" />
          <button onClick={() => remove(i)} className="text-slate-400 hover:text-red-500 text-sm px-1">✕</button>
        </div>
      ))}
      <button onClick={add} className="text-teal-600 text-sm font-semibold hover:text-teal-700">+ הוסף לינק</button>
    </div>
  );
}

function ListEditor({ block, onPatch }) {
  const items = block.props.items || [];
  const update = (i, val) => onPatch({ props: { items: items.map((it, idx) => (idx === i ? val : it)) } });
  const add = () => onPatch({ props: { items: [...items, 'פריט חדש'] } });
  const remove = (i) => onPatch({ props: { items: items.filter((_, idx) => idx !== i) } });
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2">
          <input value={it} onChange={(e) => update(i, e.target.value)} dir="rtl" className="flex-1 text-sm border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-400" />
          <button onClick={() => remove(i)} className="text-slate-400 hover:text-red-500 text-sm px-1">✕</button>
        </div>
      ))}
      <button onClick={add} className="text-teal-600 text-sm font-semibold hover:text-teal-700">+ הוסף פריט</button>
    </div>
  );
}

function GalleryEditor({ block, onPatch }) {
  const images = block.props.images || [];
  const update = (i, url) => onPatch({ props: { images: images.map((u, idx) => (idx === i ? url : u)) } });
  const add = () => onPatch({ props: { images: [...images, ''] } });
  const remove = (i) => onPatch({ props: { images: images.filter((_, idx) => idx !== i) } });
  return (
    <div className="space-y-3">
      {images.map((u, i) => (
        <div key={i} className="relative">
          <ImageField value={u} onChange={(url) => update(i, url)} />
          <button onClick={() => remove(i)} className="text-slate-400 hover:text-red-500 text-xs mt-1">✕ הסר תמונה</button>
        </div>
      ))}
      <button onClick={add} className="text-teal-600 text-sm font-semibold hover:text-teal-700">+ הוסף תמונה</button>
    </div>
  );
}

function FaqEditor({ block, onPatch }) {
  const items = block.props.items || [];
  const update = (i, patch) => onPatch({ props: { items: items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) } });
  const add = () => onPatch({ props: { items: [...items, { question: '', answer: '' }] } });
  const remove = (i) => onPatch({ props: { items: items.filter((_, idx) => idx !== i) } });
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="space-y-1.5 p-2 rounded-lg border border-slate-200">
          <input value={it.question} onChange={(e) => update(i, { question: e.target.value })} placeholder="שאלה" dir="rtl" className="w-full text-sm border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-400 font-semibold" />
          <textarea value={it.answer} onChange={(e) => update(i, { answer: e.target.value })} placeholder="תשובה" dir="rtl" rows={2} className="w-full text-sm border border-slate-200 rounded px-2 py-1 outline-none focus:border-teal-400 resize-y" />
          <button onClick={() => remove(i)} className="text-slate-400 hover:text-red-500 text-xs">✕ הסר</button>
        </div>
      ))}
      <button onClick={add} className="text-teal-600 text-sm font-semibold hover:text-teal-700">+ הוסף שאלה</button>
    </div>
  );
}

const EDITORS = { social: SocialEditor, list: ListEditor, gallery: GalleryEditor, faq: FaqEditor };

export default function BlockSettingsPanel({ block, onChange }) {
  if (!block) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400" dir="rtl">
        <p className="text-sm">בחר בלוק בקנבס כדי לערוך את ההגדרות שלו</p>
      </div>
    );
  }
  const schema = SETTINGS_SCHEMA[block.type] || [];
  const patch = (p) => onChange(p);
  const handleField = (setting, value) => {
    if (block.type === 'columns' && setting.group === 'props' && setting.key === 'count') {
      onChange({ props: { count: value, items: resizeColumnsItems(block.props.items, value) } });
      return;
    }
    onChange({ [setting.group]: { [setting.key]: value } });
  };

  return (
    <div className="h-full flex flex-col" dir="rtl">
      <div className="px-3 py-3 border-b border-slate-200">
        <h3 className="text-sm font-bold text-slate-800">הגדרות הבלוק</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {schema.map((setting) => {
          if (EDITORS[setting.type]) {
            const Editor = EDITORS[setting.type];
            return (
              <div key={setting.key}>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">{setting.label}</label>
                <Editor block={block} onPatch={patch} />
              </div>
            );
          }
          const value = setting.group === 'props' ? block.props[setting.key] : block.style[setting.key];
          return <Field key={setting.group + setting.key} setting={setting} value={value} onChange={(v) => handleField(setting, v)} />;
        })}
      </div>
    </div>
  );
}