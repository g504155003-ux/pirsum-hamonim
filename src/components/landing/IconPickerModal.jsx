import React, { useState, useMemo } from 'react';
import { X, Search } from 'lucide-react';
import {
  Star, Heart, Check, Award, Users, Clock, Phone, Mail, MapPin,
  Calendar, Shield, Zap, Gift, ShoppingBag, Coffee, Utensils, Car,
  Home, Briefcase, GraduationCap, BookOpen, Palette, Music, Camera,
  Scissors, Wrench, Truck, Building, Sparkles, Smile, ThumbsUp,
  Sun, Moon, Cloud, TreePine, Flower, Leaf, Feather, Anchor,
  Plane, Bike, Dumbbell, Stethoscope, Pill, HeartPulse, Baby,
  Dog, Cat, Wifi, Smartphone, Laptop, Tv, Printer, CreditCard,
  TrendingUp, DollarSign, Percent, Tag, Crown, Diamond, Flag,
  ChevronRight, ArrowRight, Plus, CheckCircle2, Target, Rocket,
  Lightbulb, Bell, Volume2, Eye, Hand,
} from 'lucide-react';

export const ICON_MAP = {
  Star, Heart, Check, Award, Users, Clock, Phone, Mail, MapPin,
  Calendar, Shield, Zap, Gift, ShoppingBag, Coffee, Utensils, Car,
  Home, Briefcase, GraduationCap, BookOpen, Palette, Music, Camera,
  Scissors, Wrench, Truck, Building, Sparkles, Smile, ThumbsUp,
  Sun, Moon, Cloud, TreePine, Flower, Leaf, Feather, Anchor,
  Plane, Bike, Dumbbell, Stethoscope, Pill, HeartPulse, Baby,
  Dog, Cat, Wifi, Smartphone, Laptop, Tv, Printer, CreditCard,
  TrendingUp, DollarSign, Percent, Tag, Crown, Diamond, Flag,
  ChevronRight, ArrowRight, Plus, CheckCircle2, Target, Rocket,
  Lightbulb, Bell, Volume2, Eye, Hand,
};

const ICON_NAMES = Object.keys(ICON_MAP);

const EMOJI_CATEGORIES = {
  'כללי': ['⭐', '🌟', '✨', '💫', '🔥', '💯', '✅', '✔️', '❤️', '👍', '👏', '🙌', '🎯', '🏆', '👑', '💎'],
  'עסקים': ['💼', '📞', '📧', '📍', '📅', '🔔', '📈', '💰', '💵', '🏷️', '🛒', '📦', '🎁', '💳', '🤝', '✍️'],
  'אוכל': ['☕', '🍽️', '🍕', '🍔', '🥗', '🍞', '🥐', '🍰', '🧁', '🍩', '🍪', '🍦', '🍷', '🍺', '🥤', '🧃'],
  'שירותים': ['✂️', '🔧', '🔨', '🎨', '📷', '💻', '📱', '🖨️', '🚗', '🚚', '🏠', '🏫', '📚', '🎵', '💇', '💪'],
  'טבע': ['☀️', '🌙', '☁️', '🌳', '🌲', '🌸', '🌷', '🌹', '🍃', '🪴', '🌊', '⛰️', '🌱', '🌻', '🌺', '🌴'],
  'חיות': ['🐶', '🐱', '🐦', '🐔', '🐰', '🐹', '🐠', '🦋', '🐝', '🐴', '🐄', '🐑', '🦆', '🐢', '🐜', '🦔'],
  'רפואה': ['🩺', '💊', '💉', '🏥', '❤️‍🩹', '🦷', '🧬', '🚑', '👨‍⚕️', '👩‍⚕️', '🌡️', '🩹', '🧴', '🌿', '😌', '🧘'],
  'תחבורה': ['✈️', '🚗', '🚕', '🚌', '🚚', '🚲', '🏍️', '🛵', '🚂', '⛵', '🚤', '🚁', '🛻', '🚙', '🏁', '🅿️'],
};

const STOCK_CATEGORIES = [
  { label: 'עסקים', query: 'business' },
  { label: 'אוכל', query: 'food' },
  { label: 'אנשים', query: 'people' },
  { label: 'טבע', query: 'nature' },
  { label: 'טכנולוגיה', query: 'technology' },
  { label: 'אדריכלות', query: 'architecture' },
  { label: 'בריאות', query: 'health' },
  { label: 'חינוך', query: 'education' },
];

const UNSPLASH_BASE = 'https://images.unsplash.com';

const STOCK_PHOTOS = {
  business: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1556742049-0cfed4f6a45d?w=800&q=80`, desc: 'מפגש עסקי' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1542744173-8e7e53415bb0?w=800&q=80`, desc: 'משרד מודרני' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1556761175-5973dc0f32e7?w=800&q=80`, desc: 'צוות עובדים' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1486406146926-c627a92ad1ab?w=800&q=80`, desc: 'בניין משרדים' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1600880292203-757bb62b4baf?w=800&q=80`, desc: 'לחיצת יד' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1454165804606-c3d57bc86b40?w=800&q=80`, desc: 'מסמכים ומחשב' },
  ],
  food: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1504674900247-0877df9cc836?w=800&q=80`, desc: 'ארוחה טעימה' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1490645935967-10de6ba17061?w=800&q=80`, desc: 'ארוחה בריאה' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1495474472287-4d71bcdd2085?w=800&q=80`, desc: 'בית קפה' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1565299624946-b28f40a0ae38?w=800&q=80`, desc: 'פיצה' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1568901346375-23c9450c58cd?w=800&q=80`, desc: 'המבורגר' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1513558161293-cdaf765ed2fd?w=800&q=80`, desc: 'קינוח' },
  ],
  people: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1522202176988-66273c2fd55f?w=800&q=80`, desc: 'צוות מחויך' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1573497019940-1c28c88b4f3e?w=800&q=80`, desc: 'אשת מקצוע' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1573496359142-b8d87734a5a2?w=800&q=80`, desc: 'יועצת' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1580477667995-2b94f01c9516?w=800&q=80`, desc: 'משפחה' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1542909168-82c3e7fdca5c?w=800&q=80`, desc: 'אדם מחייך' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1487412720507-e7ab37603c6f?w=800&q=80`, desc: 'דיוקן' },
  ],
  nature: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1502082553048-f009c37129b9?w=800&q=80`, desc: 'נוף הררי' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1501785888041-af3ef285b470?w=800&q=80`, desc: 'אגם ויער' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1470071459604-3b5ec3a7fe05?w=800&q=80`, desc: 'ערפל בטבע' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1441974231531-c6227db76b6e?w=800&q=80`, desc: 'יער' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1469474968028-56623f02e42e?w=800&q=80`, desc: 'הרים' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1418065460487-3e41a6c84dc5?w=800&q=80`, desc: 'שקיעה' },
  ],
  technology: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1518770660439-4636190af475?w=800&q=80`, desc: 'מעגל אלקטרוני' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1451187580459-43490279c0fa?w=800&q=80`, desc: 'טכנולוגיה' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1499750310107-5fef28a66643?w=800&q=80`, desc: 'מחשב נייד' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1551434678-e076c223a692?w=800&q=80`, desc: 'צוות טכנולוגיה' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1486312338219-ce68d2c6f44d?w=800&q=80`, desc: 'עבודה במחשב' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1531297484001-80022131f5a1?w=800&q=80`, desc: 'לפטופ' },
  ],
  architecture: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1486406146926-c627a92ad1ab?w=800&q=80`, desc: 'בניין מודרני' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1460411794035-3f290e8f5c5e?w=800&q=80`, desc: 'אדריכלות' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1431576901776-e539d3d56025?w=800&q=80`, desc: 'בניין משרדים' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1448630360428-65456807c1ec?w=800&q=80`, desc: 'בנייה' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1497366216548-37526070297c?w=800&q=80`, desc: 'משרד פתוח' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1497366811353-6870744d04b2?w=800&q=80`, desc: 'חלל עבודה' },
  ],
  health: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1505740420928-5e560c06d30e?w=800&q=80`, desc: 'אביזרי בריאות' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1576091160550-2173dba999ef?w=800&q=80`, desc: 'רפואה' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1538108149393-fbbd8181549b?w=800&q=80`, desc: 'יוגה ובריאות' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1543333995-a78aea2eee50?w=800&q=80`, desc: 'ספורט' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1517836357463-d25dfeac3438?w=800&q=80`, desc: 'כושר' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1571019613454-1cb2f99b2d8b?w=800&q=80`, desc: 'חדר כושר' },
  ],
  education: [
    { id: 1, url: `${UNSPLASH_BASE}/photo-1503676260728-1c00da094a0b?w=800&q=80`, desc: 'לימודים' },
    { id: 2, url: `${UNSPLASH_BASE}/photo-1497486751825-1233686d5d80?w=800&q=80`, desc: 'ספרים' },
    { id: 3, url: `${UNSPLASH_BASE}/photo-1523240795612-9a054b0db644?w=800&q=80`, desc: 'כיתה' },
    { id: 4, url: `${UNSPLASH_BASE}/photo-1427504494785-3a9ca7044f45?w=800&q=80`, desc: 'ספרייה' },
    { id: 5, url: `${UNSPLASH_BASE}/photo-1454165804606-c3d57bc86b40?w=800&q=80`, desc: 'למידה' },
    { id: 6, url: `${UNSPLASH_BASE}/photo-1513258496099-48168024aec0?w=800&q=80`, desc: 'השכלה' },
  ],
};

export default function IconPickerModal({ onSelect, onClose, currentMode, currentValue }) {
  const [tab, setTab] = useState(currentMode || 'icon');
  const [iconSearch, setIconSearch] = useState('');
  const [emojiCategory, setEmojiCategory] = useState('כללי');
  const [stockCategory, setStockCategory] = useState('business');

  const filteredIcons = useMemo(() => {
    if (!iconSearch) return ICON_NAMES;
    const q = iconSearch.toLowerCase();
    return ICON_NAMES.filter((n) => n.toLowerCase().includes(q));
  }, [iconSearch]);

  const renderIcon = (name, size = 28, color = '#475569') => {
    const Cmp = ICON_MAP[name];
    return Cmp ? <Cmp style={{ width: size, height: size, color }} /> : null;
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">בחר אייקון, אמוג'י או תמונה</h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex border-b border-slate-200">
          {[
            { key: 'icon', label: 'אייקונים' },
            { key: 'emoji', label: 'אמוג\'ים' },
            { key: 'stock_image', label: 'תמונות חינמיות' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${tab === t.key ? 'text-teal-600 border-b-2 border-teal-600' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'icon' && (
            <div>
              <div className="relative mb-4">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                  placeholder="חפש אייקון..."
                  className="w-full pr-10 pl-4 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-6 md:grid-cols-8 gap-2">
                {filteredIcons.map((name) => (
                  <button
                    key={name}
                    onClick={() => onSelect({ mode: 'icon', icon_name: name })}
                    className={`aspect-square flex items-center justify-center rounded-lg border transition-all hover:bg-teal-50 hover:border-teal-300 ${currentMode === 'icon' && currentValue === name ? 'border-teal-500 bg-teal-50' : 'border-slate-200'}`}
                    title={name}
                  >
                    {renderIcon(name, 24)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'emoji' && (
            <div>
              <div className="flex flex-wrap gap-2 mb-4">
                {Object.keys(EMOJI_CATEGORIES).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setEmojiCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${emojiCategory === cat ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-8 gap-2">
                {EMOJI_CATEGORIES[emojiCategory].map((emoji, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSelect({ mode: 'emoji', emoji })}
                    className={`aspect-square flex items-center justify-center rounded-lg border text-2xl transition-all hover:bg-teal-50 hover:border-teal-300 ${currentMode === 'emoji' && currentValue === emoji ? 'border-teal-500 bg-teal-50' : 'border-slate-200'}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'stock_image' && (
            <div>
              <div className="flex flex-wrap gap-2 mb-4">
                {STOCK_CATEGORIES.map((cat) => (
                  <button
                    key={cat.query}
                    onClick={() => setStockCategory(cat.query)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${stockCategory === cat.query ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {(STOCK_PHOTOS[stockCategory] || []).map((photo) => (
                  <button
                    key={photo.id}
                    onClick={() => onSelect({ mode: 'stock_image', image_url: photo.url, image_desc: photo.desc })}
                    className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all hover:border-teal-400 ${currentMode === 'stock_image' && currentValue === photo.url ? 'border-teal-500' : 'border-transparent'}`}
                  >
                    <img src={photo.url} alt={photo.desc} className="w-full h-full object-cover" loading="lazy" />
                    <span className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-xs py-1 px-2 text-center">{photo.desc}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-3 text-center">תמונות מ-Unsplash — שימוש חופשי ללא תשלום</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}