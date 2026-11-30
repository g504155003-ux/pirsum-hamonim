// Default cover per field (public/ds/covers/<key>.jpg), for an owner without a suitable atmosphere image of their own.
// The owner ticks a box in the images step and the path is saved as the cover (image_urls[0]).
// The path is fixed per field, so replacing a file in public/ds/covers updates every business that uses it.
const BASE = '/ds/covers/';

// Order matters: the specific fields come before the general ones. The sub-category comes first, then the main category, then the tags.
const COVERS = [
  [/ניקיון|תחזוקה/, 'cleaning'],
  [/צימר|נופש|תיירות|נסיעות|טיסות|מלונות|אירוח/, 'travel'],
  [/מוזיק|אולפן|כלי נגינה|זמר/, 'music'],
  [/פאות|פאנ|קוסמטיקה|טיפוח|איפור|מספר|שיער|לייזר|אפילציה/, 'beauty'],
  [/רכב|תחבורה|משלוח|הובל|הסע|מוסכ|שילוח/, 'vehicles'],
  [/אוכל|מזון|מסעד|קייטרינג|קצבי|בשר|דגים|מאפ|מכולת|מרקט|סנדוויצ|קונדיט|קיוסק/, 'food'],
  [/סת"ם|סת״ם|קודש|קדושה|יודאיקה|ספרים|הוצאה לאור|עימוד|טהרה/, 'judaica'],
  [/אירוע|שמחות|צלם|צילום|מגנט|בלונ|הפעלה|הרקדה|הגברה|תאורה/, 'events'],
  [/ביגוד|בגד|אופנה|קניות|טקסטיל|נעל|בנדנ|שטריימל|תופר|תכשיט|כלי כסף/, 'clothing'],
  [/נדל|תיווך|נכסים|דירות|שמאי|אדריכל|מדידות|התחדשות עירונית/, 'realestate'],
  [/שיפוצ|בניי?ה|לבית|חשמל|מנעול|מסגר|נגר|אינסטל|חיפוי|עיצוב פנים/, 'renovation'],
  [/פיננס|ביטוח|השקע|משכנת|חשבון|יועצי מס|כלכל|פנסי|בורסה|משפט|עורכי דין|מגשר|זכויות|זכיות/, 'finance'],
  [/בריאות|רפואה|מרפא|אופטיקה|פסיכולוג|כושר|קלינאות|ריפוי|רגשי/, 'health'],
  [/חינוך|לימוד|הדרכה|ילדים|חוג|קורס|סדנ|הרצא|הורים|תרפיה|קשב/, 'education'],
  [/סלולר|קווית|מחשב|תקשורת|אתרים|טכנולוג|אוטומצ|מערכות מידע/, 'computers'],
  [/B2B|שיווק|פרסום|מיתוג|גרפיק|משרד|עסקי|כתיבה|איור|הדפס|תמלול/, 'business'],
  [/חסד|גמ"ח|גמ״ח/, 'chesed'],
  [/בעלי מקצוע/, 'pros'],
];

const keyFor = (name) => (name ? COVERS.find(([re]) => re.test(name))?.[1] : undefined);

export const topicCoverFor = (b) => {
  const main = keyFor(b?.main_category);
  const general = main === 'pros' || main === 'business'; // too broad: the tags say more
  const key = keyFor(b?.sub_category) || (!general && main) || (b?.categories || []).map(keyFor).find(Boolean) || main;
  return `${BASE}${key || 'general'}.jpg`;
};

// The cover shown for a business: its first own (visible) image, otherwise the field's default cover.
// Display only - nothing is saved, so the cover changes the moment the owner uploads an image.
export const businessCover = (b) => {
  const hidden = b?.hidden_image_urls || [];
  return (b?.image_urls || []).find((u) => u && !hidden.includes(u)) || topicCoverFor(b);
};

export const isTopicCover = (url) => typeof url === 'string' && url.startsWith(BASE);

// Emails and share tags need a full address
export const absoluteImageUrl = (url) => (typeof url === 'string' && url.startsWith('/') ? `${window.location.origin}${url}` : url);
