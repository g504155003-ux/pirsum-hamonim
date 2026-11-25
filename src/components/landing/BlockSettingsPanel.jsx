import React, { useState } from 'react';
import { X, Save, Loader2, Smile, Square, Crown, Zap, Droplet, Flame, Minus, Sparkles, Palette, Heart, Moon } from 'lucide-react';
import { BLOCK_TYPES, ANIMATION_TYPES, FONT_FAMILIES, FONT_SIZE_PRESETS, FONT_WEIGHT_PRESETS, STYLE_PRESETS } from '@/lib/landingBlocks';
import IconPickerModal from './IconPickerModal';
import { ICON_MAP } from './IconPickerModal';

const PRESET_ICONS = { Square, Crown, Zap, Droplet, Flame, Minus, Sparkles, Palette, Heart, Moon };

export default function BlockSettingsPanel({ block, onUpdateStyle, onUpdateProps, onClose, onSave, isSaving }) {
  const [showIconPicker, setShowIconPicker] = useState(false);
  if (!block) return null;
  const { props: p, style: s, type } = block;
  const bt = BLOCK_TYPES.find(b => b.type === type);
  const has = (key) => s[key] !== undefined;

  const handleIconSelect = ({ mode, icon_name, emoji, image_url, image_desc }) => {
    const updates = { mode };
    if (icon_name) updates.icon_name = icon_name;
    if (emoji) updates.emoji = emoji;
    if (image_url) { updates.image_url = image_url; updates.image_desc = image_desc || ''; }
    onUpdateProps(updates);
    setShowIconPicker(false);
  };

  const currentMode = p.mode || 'icon';
  const currentValue = currentMode === 'icon' ? p.icon_name : currentMode === 'emoji' ? p.emoji : p.image_url;

  return (
    <div className="fixed inset-x-0 bottom-0 h-[58dvh] rounded-t-2xl md:rounded-none md:inset-x-auto md:bottom-auto md:left-0 md:top-32 md:h-[calc(100%-8rem)] md:w-80 bg-white shadow-2xl z-[46] md:z-30 overflow-y-auto border-r border-slate-200" dir="rtl" onClick={(e) => e.stopPropagation()}>
      <div className="sticky top-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between z-10">
        <h3 className="font-bold text-slate-900">{bt?.label || type}</h3>
        <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X className="w-5 h-5" /></button>
      </div>
      <div className="p-4 space-y-6">
        <button
          onClick={onSave}
          disabled={isSaving}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg px-4 py-2.5 text-sm transition-colors disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          שמירת שינויים
        </button>
        <Section title="סגנון עיצוב">
          <div className="grid grid-cols-2 gap-2">
            {STYLE_PRESETS.map(preset => {
              const Icon = PRESET_ICONS[preset.icon] || PRESET_ICONS.Square;
              const isActive = (s.stylePreset || 'default') === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => onUpdateStyle({ ...preset.style, stylePreset: preset.id })}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border-2 transition-all text-xs font-medium ${
                    isActive ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </Section>
        <Section title="צבעים">
          <ColorRow label="רקע" value={s.bg_color || '#ffffff'} onChange={(v) => onUpdateStyle({ bg_color: v })} />
          <ColorRow label="טקסט" value={s.text_color || '#1e293b'} onChange={(v) => onUpdateStyle({ text_color: v })} />
          {(type === 'hero' || type === 'cta' || type === 'contact_form' || type === 'share') && (
            <>
              <ColorRow label="כפתור" value={s.button_color || '#0d9488'} onChange={(v) => onUpdateStyle({ button_color: v })} />
              <ColorRow label="טקסט כפתור" value={s.button_text_color || s.text_color || '#ffffff'} onChange={(v) => onUpdateStyle({ button_text_color: v })} />
            </>
          )}
          {type === 'countdown' && (
            <ColorRow label="צבע מספרים" value={s.accent_color || '#fbbf24'} onChange={(v) => onUpdateStyle({ accent_color: v })} />
          )}
        </Section>
        <Section title="פריסה">
          <SelectRow label="ריווח" value={s.padding} options={PADDING_OPTS} onChange={(v) => onUpdateStyle({ padding: v })} />
          {has('align') && <SelectRow label="יישור" value={s.align} options={ALIGN_OPTS} onChange={(v) => onUpdateStyle({ align: v })} />}
          <SelectRow label="גובה" value={s.height} options={HEIGHT_OPTS} onChange={(v) => onUpdateStyle({ height: v })} />
        </Section>
        <Section title="הנפשה">
          <SelectRow label="סוג" value={s.animation || 'none'} options={ANIMATION_TYPES.map(a => [a.value, a.label])} onChange={(v) => onUpdateStyle({ animation: v })} />
        </Section>
        <Section title="גופן וגודל כיתוב">
          <FontFamilyRow value={s.font_family || "'Assistant', sans-serif"} onChange={(v) => onUpdateStyle({ font_family: v })} />
          <SelectRow label="גודל בסיס" value={s.font_size || '16px'} options={FONT_SIZE_PRESETS.map(f => [f.value, f.label])} onChange={(v) => onUpdateStyle({ font_size: v })} />
          <SelectRow label="עובי גופן" value={s.font_weight || '400'} options={FONT_WEIGHT_PRESETS.map(f => [f.value, f.label])} onChange={(v) => onUpdateStyle({ font_weight: v })} />
        </Section>
        {(type === 'hero' || type === 'cta') && (
          <Section title="כפתור">
            <div>
              <label className="text-xs text-slate-500">קישור</label>
              <input value={p.button_link || ''} onChange={(e) => onUpdateProps({ button_link: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="tel:0501234567" dir="ltr" />
            </div>
          </Section>
        )}
        {type === 'features' && (
          <Section title="פריסה">
            <SelectRow label="עמודות" value={String(p.columns || 3)} options={[['1','1 (במרכז)'],['2','2'],['3','3']]} onChange={(v) => onUpdateProps({ columns: parseInt(v) })} />
          </Section>
        )}
        {type === 'gallery' && (
          <Section title="גלריה">
            <SelectRow label="תצורה" value={p.layout || 'grid'} options={[['grid','רשת תמונות'],['slider','סליידר נע']]} onChange={(v) => onUpdateProps({ layout: v })} />
            {(p.layout || 'grid') === 'grid' ? (
              <SelectRow label="עמודות" value={String(p.columns)} options={[['2','2'],['3','3'],['4','4']]} onChange={(v) => onUpdateProps({ columns: parseInt(v) })} />
            ) : (
              <>
                <SelectRow label="תמונות במסך" value={String(p.slides_to_show || 1)} options={[['1','1'],['2','2'],['3','3']]} onChange={(v) => onUpdateProps({ slides_to_show: parseInt(v) })} />
                <ToggleRow label="הפעלה אוטומטית" value={!!p.autoplay} onChange={(v) => onUpdateProps({ autoplay: v })} />
                {p.autoplay && (
                  <SelectRow label="מהירות החלפה" value={String(p.slider_interval || 4000)} options={[['2000','מהיר (2 שניות)'],['4000','רגיל (4 שניות)'],['6000','איטי (6 שניות)']]} onChange={(v) => onUpdateProps({ slider_interval: parseInt(v) })} />
                )}
                <ToggleRow label="לולאה אינסופית" value={p.loop !== false} onChange={(v) => onUpdateProps({ loop: v })} />
                <ToggleRow label="חצי ניווט" value={p.show_arrows !== false} onChange={(v) => onUpdateProps({ show_arrows: v })} />
                <ToggleRow label="נקודות ניווט" value={p.show_dots !== false} onChange={(v) => onUpdateProps({ show_dots: v })} />
              </>
            )}
          </Section>
        )}
        {type === 'contact_form' && (
          <Section title="תצוגת טופס">
            <ToggleRow label="שדה טלפון" value={p.show_phone} onChange={(v) => onUpdateProps({ show_phone: v })} />
          </Section>
        )}
        {type === 'contact' && (
          <Section title="תצוגה">
            <ToggleRow label="טלפון" value={p.show_phone} onChange={(v) => onUpdateProps({ show_phone: v })} />
            <ToggleRow label="WhatsApp" value={p.show_whatsapp} onChange={(v) => onUpdateProps({ show_whatsapp: v })} />
            <ToggleRow label="כתובת" value={p.show_address} onChange={(v) => onUpdateProps({ show_address: v })} />
            <ToggleRow label="שעות פתיחה" value={p.show_hours} onChange={(v) => onUpdateProps({ show_hours: v })} />
          </Section>
        )}
        {type === 'image' && <ToggleRow label="פינות מעוגלות" value={!!p.rounded} onChange={(v) => onUpdateProps({ rounded: v })} />}
        {type === 'countdown' && (
          <Section title="הגדרות טיימר">
            <div>
              <label className="text-xs text-slate-500">תאריך ושעת סיום</label>
              <input
                type="datetime-local"
                value={p.end_date || ''}
                onChange={(e) => onUpdateProps({ end_date: e.target.value })}
                className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">הודעה לאחר פקיעת המבצע</label>
              <input
                type="text"
                value={p.expired_message || ''}
                onChange={(e) => onUpdateProps({ expired_message: e.target.value })}
                className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              />
            </div>
          </Section>
        )}
        {type === 'icon' && (
          <>
            <Section title="בחירת אלמנט">
              <button
                onClick={() => setShowIconPicker(true)}
                className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-teal-400 hover:bg-teal-50 rounded-lg py-3 text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors"
              >
                <Smile className="w-4 h-4" /> בחר / החלף אייקון, אמוג'י או תמונה
              </button>
              <div className="mt-3 flex items-center justify-center p-3 bg-slate-50 rounded-lg">
                <IconPreview mode={currentMode} icon_name={p.icon_name} emoji={p.emoji} image_url={p.image_url} color={s.icon_color} size={parseInt(s.icon_size) || 48} />
              </div>
            </Section>
            {currentMode === 'icon' && (
              <Section title="צבע אייקון">
                <ColorRow label="צבע" value={s.icon_color || '#0d9488'} onChange={(v) => onUpdateStyle({ icon_color: v })} />
              </Section>
            )}
            <Section title="גודל">
              <RangeRow label="גודל (px)" value={parseInt(s.icon_size) || 48} min={16} max={200} step={2} onChange={(v) => onUpdateStyle({ icon_size: String(v) })} />
            </Section>
          </>
        )}
        {type === 'recommendations' && (
          <Section title="תצוגת המלצות">
            <ToggleRow label="הצג דירוג כוכבים" value={!!p.show_rating} onChange={(v) => onUpdateProps({ show_rating: v })} />
            <ToggleRow label="הצג שם" value={!!p.show_name} onChange={(v) => onUpdateProps({ show_name: v })} />
            <SelectRow label="מספר המלצות" value={String(p.max_display)} options={[['3','3'],['6','6'],['9','9'],['12','12']]} onChange={(v) => onUpdateProps({ max_display: parseInt(v) })} />
          </Section>
        )}
        {type === 'faq' && (
          <Section title="תצוגת שאלות ותשובות">
            <SelectRow label="מצב פתיחה" value={p.expand_mode || 'accordion'} options={[['accordion','פתיחה בלחיצה (+)'],['always_open','תמיד פתוח']]} onChange={(v) => onUpdateProps({ expand_mode: v })} />
            <p className="text-xs text-slate-400 leading-relaxed pt-1">
              במצב "פתיחה בלחיצה" כל שאלה מקופלת ונפתחת בלחיצה על ה-+. במצב "תמיד פתוח" כל התשובות מוצגות תמיד.
              <br />
              השאלות והתשובות עצמן נערכות ישירות בתצוגה המקדימה - לחצו על הטקסט כדי לערוך.
            </p>
          </Section>
        )}
        {type === 'share' && (
          <Section title="אפשרויות שיתוף">
            <ToggleRow label="כפתור וואטסאפ" value={p.show_whatsapp} onChange={(v) => onUpdateProps({ show_whatsapp: v })} />
            <div>
              <label className="text-xs text-slate-500">טקסט כפתור וואטסאפ</label>
              <input value={p.whatsapp_text || ''} onChange={(e) => onUpdateProps({ whatsapp_text: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="שלח בוואטסאפ" />
            </div>
            <ToggleRow label="כפתור העתקת קישור" value={p.show_copy_link} onChange={(v) => onUpdateProps({ show_copy_link: v })} />
            <div>
              <label className="text-xs text-slate-500">טקסט כפתור העתקה</label>
              <input value={p.copy_text || ''} onChange={(e) => onUpdateProps({ copy_text: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="העתק קישור" />
            </div>
            <ToggleRow label="כפתור שיתוף נוסף" value={p.show_native_share} onChange={(v) => onUpdateProps({ show_native_share: v })} />
            <div>
              <label className="text-xs text-slate-500">טקסט כפתור שיתוף</label>
              <input value={p.share_btn_text || ''} onChange={(e) => onUpdateProps({ share_btn_text: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="אפשרויות נוספות" />
            </div>
            <div>
              <label className="text-xs text-slate-500">טקסט מותאם לשיתוף (מצורף לקישור)</label>
              <textarea value={p.share_text || ''} onChange={(e) => onUpdateProps({ share_text: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" rows={2} placeholder="מזמין אותך לצפות בדף שלי:" />
            </div>
          </Section>
        )}
        {showIconPicker && type === 'icon' && (
          <IconPickerModal
            currentMode={currentMode}
            currentValue={currentValue}
            onSelect={handleIconSelect}
            onClose={() => setShowIconPicker(false)}
          />
        )}
      </div>
    </div>
  );
}

const PADDING_OPTS = [['none','ללא'],['small','קטן'],['medium','בינוני'],['large','גדול'],['xlarge','גדול מאוד']];
const ALIGN_OPTS = [['right','ימין'],['center','מרכז'],['left','שמאל']];
const HEIGHT_OPTS = [['auto','אוטומטי'],['small','קטן'],['medium','בינוני'],['large','גדול'],['full','מסך מלא']];

function Section({ title, children }) {
  return <div className="space-y-3"><h4 className="text-sm font-bold text-slate-700">{title}</h4>{children}</div>;
}
function ColorRow({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-600">{label}</span>
      <div className="flex items-center gap-2">
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="w-24 px-2 py-1 border rounded text-xs font-mono" dir="ltr" />
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="w-8 h-8 rounded cursor-pointer border" />
      </div>
    </div>
  );
}
function SelectRow({ label, value, options, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-600">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="px-3 py-1.5 border rounded-lg text-sm bg-white">
        {options.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
      </select>
    </div>
  );
}
function ToggleRow({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-600">{label}</span>
      <button onClick={() => onChange(!value)} className={`w-10 h-6 rounded-full transition-colors relative ${value ? 'bg-teal-500' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${value ? 'right-0.5' : 'right-4'}`} />
      </button>
    </div>
  );
}
function FontFamilyRow({ value, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-600">משפחת גופן</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="px-3 py-1.5 border rounded-lg text-sm bg-white max-w-[170px]" style={{ fontFamily: value }}>
        {FONT_FAMILIES.map(f => <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>{f.label}</option>)}
      </select>
    </div>
  );
}
function RangeRow({ label, value, min, max, step, onChange }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-600">{label}</span>
        <span className="text-xs text-slate-400 font-mono">{value}px</span>
      </div>
      <input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(parseInt(e.target.value))} className="w-full accent-teal-600" />
    </div>
  );
}
function IconPreview({ mode, icon_name, emoji, image_url, color, size }) {
  if (mode === 'stock_image' && image_url) {
    return <img src={image_url} alt="תצוגה" className="rounded-lg" style={{ height: size * 2, width: 'auto', maxWidth: '100%', objectFit: 'contain' }} />;
  }
  if (mode === 'emoji' && emoji) {
    return <span style={{ fontSize: `${size * 1.5}px`, lineHeight: 1 }}>{emoji}</span>;
  }
  const Cmp = ICON_MAP[icon_name] || ICON_MAP.Star;
  return <Cmp style={{ width: size * 1.5, height: size * 1.5, color: color || '#0d9488' }} />;
}