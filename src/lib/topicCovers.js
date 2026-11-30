// Default cover per main category (public/ds/covers/<key>.jpg, her images, 25.11.2026).
// Shown automatically for every business that has no image of its own; nothing is written to the record.
// The path is fixed per category, so replacing a file in public/ds/covers updates every business that shows it.
const BASE = '/ds/covers/';

// The site's main categories (SuperCategory names), one image each
const BY_CATEGORY = {
  'אוכל, מסעדות ומזון': 'food',
  'אירועים ושמחות': 'events',
  'בעלי מקצוע': 'pros',
  'בריאות, רפואה ורווחה': 'health',
  'הדרכה, חינוך וילדים': 'education',
  'לבית, בנייה ושיפוצים': 'renovation',
  'לימודים ומקצועות': 'study',
  'מוזיקה, אולפנים וכלי נגינה': 'music',
  'מחשבים, תקשורת וסלולר': 'computers',
  'נדל"ן, נכסים והשקעות': 'realestate',
  'ספרים, הוצאה לאור ויודאיקה': 'books',
  'פאות, קוסמטיקה וטיפוח': 'beauty',
  'פיננסים, משפט ועסקים': 'finance',
  'קודש ויודאיקה': 'judaica',
  'קניות, אופנה וטקסטיל': 'clothing',
  'רכב, תחבורה ומשלוחים': 'vehicles',
  'שירותים, ייעוץ ומחשוב לעסקים (B2B)': 'business',
  'תיירות, נופש ואירוח': 'travel',
};

// For records whose main_category is not one of these (older records, a renamed or a new category).
// Order matters: the specific fields come before the general ones.
const KEYWORDS = [
  [/צימר|נופש|תיירות|נסיעות|טיסות|מלונות/, 'travel'],
  [/מוזיק|אולפן|כלי נגינה|זמר/, 'music'],
  [/פאות|פאנ|קוסמטיקה|טיפוח|איפור|מאפר|מספר|שיער|לייזר|אפילציה/, 'beauty'],
  [/רכב|תחבורה|משלוח|הובל|הסע|מוסכ|שילוח/, 'vehicles'],
  [/אירוע|שמחות|מסיב|צלם|צילום|מגנט|בלונ|הפעלה|הרקדה|הגברה|תאורה|קייטרינג|קיטרינג|פרחים/, 'events'],
  [/אוכל|מזון|מסעד|קצבי|בשר|דגים|מאפי|מכולת|מרקט|סנדוויצ|קונדיט|קיוסק/, 'food'],
  [/סת"ם|סת״ם|קודש|קדושה|ספר תורה|תפילין|יודאיקה|טהרה/, 'judaica'],
  [/ספרים|הוצאה לאור|עימוד|תמלול|איור|עלונים/, 'books'],
  [/ביגוד|בגד|הלבש|אופנה|קניות|טקסטיל|נעל|בנדנ|שטריימל|תופר|תכשיט|כלי כסף/, 'clothing'],
  [/נדל|תיווך|נכסים|דירות|שמאי|מדידות|התחדשות עירונית/, 'realestate'],
  [/פיננס|ביטוח|השקע|משכנת|חשבון|יועצי מס|כלכל|פנסי|בורסה|משפט|עור(?:ך|כי) דין|מגשר|זכויות|זכיות/, 'finance'],
  [/שיפוצ|בניי?ה|לבית|חשמל|מנעול|מסגר|נגר|אינסטל|חיפוי|אדריכל|עיצוב פנים|ריהוט/, 'renovation'],
  [/בריאות|רפוא|מרפא|אופטיקה|פסיכולוג|כושר|קלינאות|ריפוי|רגשי/, 'health'],
  [/חינוך|הדרכה|ילדים|חוג|סדנ|הרצא|הורים|תרפיה|קשב/, 'education'],
  [/לימוד|קורס|מקצועות/, 'study'],
  [/סלולר|קווית|מחשב|תקשורת|טכנולוג|מערכות מידע/, 'computers'],
  [/B2B|שיווק|פרסום|מיתוג|גרפיק|משרד|עסקי|אתרים|אוטומצ|כתיבה|הדפס|ניקיון|תחזוקה/, 'business'],
  [/בעלי מקצוע/, 'pros'],
];

const clean = (name) => (name || '').replace(/״/g, '"').replace(/\s+/g, ' ').trim();
const keyFor = (name) => (name ? KEYWORDS.find(([re]) => re.test(name))?.[1] : undefined);

// The main category decides. Only when it is missing or unknown do the sub-category, the tags and finally the business name help; 'general' = nothing to go by.
export const topicCoverFor = (b) => {
  const key = BY_CATEGORY[clean(b?.main_category)]
    || [b?.main_category, b?.sub_category, ...(b?.categories || []), b?.name].map(keyFor).find(Boolean);
  return `${BASE}${key || 'general'}.jpg`;
};

export const isTopicCover = (url) => typeof url === 'string' && url.startsWith(BASE);

// A default cover that was saved on the record (the owner's tick) follows the business's current category
const current = (b, url) => (isTopicCover(url) ? topicCoverFor(b) : url);

// The business's own first image, or null (a saved default cover counts: the owner chose it)
export const ownCoverOf = (b) => {
  const url = (b?.image_urls || []).find(Boolean);
  return url ? current(b, url) : null;
};

// The image of a business card / thumbnail: its own first image, otherwise its category's image
export const coverOf = (b) => ownCoverOf(b) || topicCoverFor(b);

// The images of the business page: its own visible images, otherwise its category's image
export const pageImagesOf = (b) => {
  const hidden = b?.hidden_image_urls || [];
  const own = (b?.image_urls || []).filter((u) => u && !hidden.includes(u)).map((u) => current(b, u));
  return own.length ? own : [topicCoverFor(b)];
};

// Emails and share tags need a full address
export const absoluteImageUrl = (url) => (typeof url === 'string' && url.startsWith('/') ? `${window.location.origin}${url}` : url);
