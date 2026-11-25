import { LOGO_URL } from './mchadashEmail';
// רכיבי עורך המיילים מבוסס בלוקים — רישום, מפעלי ברירת מחדל, סכמת הגדרות, מיגרציה ופורמט אחסון.
import {
  LayoutTemplate, Heading, Type, Image, MousePointerClick,
  Columns, Minus, MoveVertical, Share2, PanelBottom,
  List, Quote, Images, HelpCircle, Ticket, PenLine,
} from 'lucide-react';

export const FORMAT_VERSION = 'blocks-v1';
export const FONT_FAMILY = "'Assistant', Arial, sans-serif";
export const PADDING = { none: '0', small: '12px 20px', medium: '24px 28px', large: '40px 28px' };
export const pad = (p) => PADDING[p] || PADDING.medium;

export const SOCIAL = {
  facebook: { label: 'פייסבוק', emoji: '📘' },
  instagram: { label: 'אינסטגרם', emoji: '📸' },
  whatsapp: { label: 'וואטסאפ', emoji: '💬' },
  youtube: { label: 'יוטיוב', emoji: '▶️' },
  telegram: { label: 'טלגרם', emoji: '✈️' },
  website: { label: 'אתר', emoji: '🌐' },
};
export const SOCIAL_OPTIONS = Object.keys(SOCIAL);

let _seq = 0;
export const uid = () => `b${Date.now().toString(36)}${(_seq++).toString(36)}`;
const base = (type, props = {}, style = {}) => ({ id: uid(), type, props, style });

export const BLOCK_TYPES = [
  { type: 'header', label: 'כותרת עליונה', icon: LayoutTemplate, factory: () => base('header', { logo_text: 'מ׳חדש', logo_url: LOGO_URL }, { bg_color: '#ffffff', color: '#11457a', padding: 'small', align: 'center' }) },
  { type: 'heading', label: 'כותרת', icon: Heading, factory: () => base('heading', { text: 'כותרת חדשה' }, { bg_color: '#ffffff', color: '#11457a', font_size: 28, align: 'center', padding: 'medium' }) },
  { type: 'text', label: 'טקסט', icon: Type, factory: () => base('text', { content: '<p>כתוב כאן את הטקסט שלך...</p>' }, { bg_color: '#ffffff', color: '#2b3f55', font_size: 16, align: 'right', padding: 'medium', line_height: 1.7 }) },
  { type: 'image', label: 'תמונה', icon: Image, factory: () => base('image', { src: '', alt: '', link: '' }, { bg_color: '#ffffff', padding: 'medium', align: 'center', rounded: true, width: 100 }) },
  { type: 'button', label: 'כפתור', icon: MousePointerClick, factory: () => base('button', { text: 'לחץ כאן', url: '' }, { bg_color: '#fbc403', text_color: '#11457a', radius: 50, padding: 'medium', align: 'center', font_size: 16 }) },
  { type: 'columns', label: 'עמודות', icon: Columns, factory: () => base('columns', { count: 2, items: [{ content: '<p>עמודה ראשונה</p>' }, { content: '<p>עמודה שנייה</p>' }] }, { bg_color: '#ffffff', color: '#334155', padding: 'medium', gap: 12, font_size: 16 }) },
  { type: 'divider', label: 'קו מפריד', icon: Minus, factory: () => base('divider', {}, { color: '#e3eaf2', thickness: 1, padding: 'small', bg_color: '#ffffff' }) },
  { type: 'spacer', label: 'רווח', icon: MoveVertical, factory: () => base('spacer', {}, { height: 40, bg_color: '#ffffff' }) },
  { type: 'social', label: 'לינקים חברתיים', icon: Share2, factory: () => base('social', { links: [{ platform: 'facebook', url: '' }, { platform: 'instagram', url: '' }, { platform: 'whatsapp', url: '' }] }, { bg_color: '#ffffff', color: '#11457a', padding: 'medium' }) },
  { type: 'footer', label: 'כותרת תחתונה', icon: PanelBottom, factory: () => base('footer', { text: 'נשלח מפלטפורמת מ׳חדש', show_unsubscribe: true }, { bg_color: '#fdf8ec', color: '#5b7593', padding: 'medium', font_size: 13, align: 'center' }) },
  { type: 'list', label: 'רשימה', icon: List, factory: () => base('list', { items: ['פריט ראשון', 'פריט שני', 'פריט שלישי'], ordered: false }, { bg_color: '#ffffff', color: '#334155', font_size: 16, padding: 'medium' }) },
  { type: 'quote', label: 'ציטוט', icon: Quote, factory: () => base('quote', { text: 'ציטוט משמעותי שמדגיש את המסר שלך', author: '— מחבר' }, { bg_color: '#f4f7fb', color: '#11457a', accent: '#fbc403', font_size: 18, padding: 'medium', align: 'right' }) },
  { type: 'gallery', label: 'גלריית תמונות', icon: Images, factory: () => base('gallery', { images: ['', ''], columns: 2 }, { bg_color: '#ffffff', padding: 'medium', rounded: true }) },
  { type: 'faq', label: 'שאלות ותשובות', icon: HelpCircle, factory: () => base('faq', { items: [{ question: 'שאלה ראשונה?', answer: 'תשובה לשאלה הראשונה.' }, { question: 'שאלה שנייה?', answer: 'תשובה לשאלה השנייה.' }] }, { bg_color: '#ffffff', color: '#334155', accent: '#11457a', font_size: 16, padding: 'medium' }) },
  { type: 'coupon', label: 'קוד הנחה', icon: Ticket, factory: () => base('coupon', { title: 'מבצע מיוחד!', description: 'הזן את הקוד בקופה וקבל 20% הנחה', code: 'SAVE20' }, { bg_color: '#fffbeb', text_color: '#7a5a00', accent: '#11457a', padding: 'medium', align: 'center' }) },
  { type: 'signature', label: 'חתימה', icon: PenLine, factory: () => base('signature', { name: 'שם מלא', title: 'תפקיד / עסק', phone: '050-0000000', email: 'mail@example.com' }, { bg_color: '#ffffff', color: '#334155', font_size: 14, padding: 'medium', align: 'right' }) },
];

const BY_TYPE = Object.fromEntries(BLOCK_TYPES.map((b) => [b.type, b]));
export const createBlock = (type) => BY_TYPE[type]?.factory() || null;

// סכמת הגדרות לכל בלוק — משמשת את סרגל ההגדרות הצדדי.
// type: text | url | number | range | textarea | color | select | toggle | image | social
export const SETTINGS_SCHEMA = {
  header: [
    { group: 'props', key: 'logo_text', label: 'טקסט לוגו', type: 'text' },
    { group: 'props', key: 'logo_url', label: 'תמונת לוגו', type: 'image' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  heading: [
    { group: 'props', key: 'text', label: 'טקסט הכותרת', type: 'text' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 16, max: 48, step: 1, unit: 'px' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  text: [
    { group: 'props', key: 'content', label: 'תוכן (ניתן לערוך ישירות בקנבס)', type: 'textarea' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 12, max: 28, step: 1, unit: 'px' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'line_height', label: 'גובה שורה', type: 'range', min: 1.2, max: 2.4, step: 0.1 },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  image: [
    { group: 'props', key: 'src', label: 'תמונה', type: 'image' },
    { group: 'props', key: 'alt', label: 'טקסט חלופי', type: 'text' },
    { group: 'props', key: 'link', label: 'קישור (URL)', type: 'url' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'width', label: 'רוחב', type: 'range', min: 20, max: 100, step: 5, unit: '%' },
    { group: 'style', key: 'rounded', label: 'פינות מעוגלות', type: 'toggle' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  button: [
    { group: 'props', key: 'text', label: 'טקסט הכפתור', type: 'text' },
    { group: 'props', key: 'url', label: 'קישור (URL)', type: 'url' },
    { group: 'style', key: 'bg_color', label: 'צבע הכפתור', type: 'color' },
    { group: 'style', key: 'text_color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 12, max: 24, step: 1, unit: 'px' },
    { group: 'style', key: 'radius', label: 'עיגול פינות', type: 'range', min: 0, max: 30, step: 1, unit: 'px' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  columns: [
    { group: 'props', key: 'count', label: 'מספר עמודות', type: 'select', options: [2, 3] },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 12, max: 22, step: 1, unit: 'px' },
    { group: 'style', key: 'gap', label: 'ריווח בין עמודות', type: 'range', min: 0, max: 32, step: 2, unit: 'px' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  divider: [
    { group: 'style', key: 'color', label: 'צבע הקו', type: 'color' },
    { group: 'style', key: 'thickness', label: 'עובי הקו', type: 'range', min: 1, max: 8, step: 1, unit: 'px' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'padding', label: 'ריווח מסביב', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  spacer: [
    { group: 'style', key: 'height', label: 'גובה', type: 'range', min: 8, max: 160, step: 4, unit: 'px' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
  ],
  social: [
    { group: 'props', key: 'links', label: 'לינקים חברתיים', type: 'social' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  footer: [
    { group: 'props', key: 'text', label: 'טקסט', type: 'text' },
    { group: 'props', key: 'show_unsubscribe', label: 'הצג קישור הסרה', type: 'toggle' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 11, max: 18, step: 1, unit: 'px' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  list: [
    { group: 'props', key: 'items', label: 'פריטים', type: 'list' },
    { group: 'props', key: 'ordered', label: 'רשימה ממוספרת', type: 'toggle' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 12, max: 24, step: 1, unit: 'px' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  quote: [
    { group: 'props', key: 'text', label: 'טקסט הציטוט', type: 'textarea' },
    { group: 'props', key: 'author', label: 'מחבר', type: 'text' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'accent', label: 'צבע פס הדגשה', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 14, max: 26, step: 1, unit: 'px' },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  gallery: [
    { group: 'props', key: 'images', label: 'תמונות', type: 'gallery' },
    { group: 'props', key: 'columns', label: 'עמודות', type: 'select', options: [2, 3] },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
    { group: 'style', key: 'rounded', label: 'פינות מעוגלות', type: 'toggle' },
  ],
  faq: [
    { group: 'props', key: 'items', label: 'שאלות ותשובות', type: 'faq' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'accent', label: 'צבע כותרת שאלה', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 12, max: 20, step: 1, unit: 'px' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
  ],
  coupon: [
    { group: 'props', key: 'title', label: 'כותרת', type: 'text' },
    { group: 'props', key: 'description', label: 'תיאור', type: 'textarea' },
    { group: 'props', key: 'code', label: 'קוד הנחה', type: 'text' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'text_color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'accent', label: 'צבע קוד', type: 'color' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
  ],
  signature: [
    { group: 'props', key: 'name', label: 'שם', type: 'text' },
    { group: 'props', key: 'title', label: 'תפקיד', type: 'text' },
    { group: 'props', key: 'phone', label: 'טלפון', type: 'text' },
    { group: 'props', key: 'email', label: 'מייל', type: 'text' },
    { group: 'style', key: 'bg_color', label: 'צבע רקע', type: 'color' },
    { group: 'style', key: 'color', label: 'צבע טקסט', type: 'color' },
    { group: 'style', key: 'font_size', label: 'גודל גופן', type: 'range', min: 12, max: 18, step: 1, unit: 'px' },
    { group: 'style', key: 'padding', label: 'ריווח פנימי', type: 'select', options: ['none', 'small', 'medium', 'large'] },
    { group: 'style', key: 'align', label: 'יישור', type: 'select', options: ['right', 'center', 'left'] },
  ],
};

const safeParse = (s) => { try { return JSON.parse(s); } catch { return null; } };

export function parseDesign(design) {
  if (!design) return { version: FORMAT_VERSION, blocks: [] };
  const d = typeof design === 'string' ? safeParse(design) : design;
  if (d && d.version === FORMAT_VERSION && Array.isArray(d.blocks)) {
    return { version: FORMAT_VERSION, blocks: d.blocks.map((b) => ({ ...b, id: b.id || uid() })) };
  }
  return null; // מורשת
}

export function isLegacyDesign(design) {
  if (!design) return false;
  const d = typeof design === 'string' ? safeParse(design) : design;
  return !d || d.version !== FORMAT_VERSION;
}

export function serializeDesign(blocks) {
  return JSON.stringify({ version: FORMAT_VERSION, blocks });
}

// כאשר משנים מספר עמודות — התאמת מערך הפריטים.
export function resizeColumnsItems(items = [], count) {
  const next = items.slice(0, count);
  while (next.length < count) next.push({ content: '<p>עמודה חדשה</p>' });
  return next;
}