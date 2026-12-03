export const ARTICLE_TYPES = [
  { value: 'article', label: 'מאמר מקצועי', className: 'bg-teal-50 text-teal-700 border-teal-100' },
  { value: 'tip', label: 'טיפ קצר', className: 'bg-amber-50 text-amber-700 border-amber-100' },
  { value: 'guide', label: 'מדריך', className: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
  { value: 'update', label: 'עדכון מקצועי', className: 'bg-slate-100 text-slate-700 border-slate-200' },
];

export const ARTICLE_CATEGORIES = [
  'פיננסים ועסקים',
  'בית ושיפוצים',
  'מחשבים וטכנולוגיה',
  'חינוך והדרכה',
  'בריאות ורפואה',
  'משפטים ורגולציה',
  'רכב ותחבורה',
  'אירועים ופנאי',
];

export function getTypeMeta(value) {
  return ARTICLE_TYPES.find((t) => t.value === value) || ARTICLE_TYPES[0];
}

export const STATUS_LABELS = {
  scheduled:{label:'מתוזמן',className:'bg-indigo-50 text-indigo-700'},
  draft: { label: 'טיוטה', className: 'bg-slate-100 text-slate-600' },
  pending: { label: 'ממתין לאישור', className: 'bg-amber-50 text-amber-700' },
  published: { label: 'פורסם', className: 'bg-teal-50 text-teal-700' },
  rejected: { label: 'נדחה', className: 'bg-red-50 text-red-700' },
};