// Animated category icons (public/ds/categories) matched to the site's super-categories by keyword
const ICONS = [
  [/בעלי מקצוע/, 'pros'],
  [/מזון|אוכל|מסעד|קייטרינג/, 'food'], [/ביגוד|אופנה|קניות|טקסטיל/, 'clothing'], [/שיפוצ|בני|לבית|נדל/, 'renovation'],
  [/בריאות|רפואה|טיפוח|קוסמטיקה/, 'health'], [/חינוך|לימוד|הדרכה|ילדים/, 'education'], [/אירוע|שמחות|מוזיקה/, 'events'],
  [/פיננס|משפט|ביטוח|השקע/, 'finance'], [/מחשב|תקשורת|סלולר|B2B/, 'computers'], [/רכב|תחבורה|משלוח|תיירות/, 'vehicles'],
  [/ניקיון|תחזוקה/, 'cleaning'], [/יודאיקה|קודש|ספרים|סת"ם/, 'judaica'], [/חסד|גמ"ח|גמ״ח/, 'chesed'],
];

export const categoryIconFor = (name) => ICONS.find(([re]) => re.test(name || ''))?.[1];

// Stand-in for a business without a logo: its field's icon (by main category), until the owner uploads one
export const categoryIconUrl = (name) => { const k = categoryIconFor(name); return k ? `/ds/categories/${k}.svg` : null; };
