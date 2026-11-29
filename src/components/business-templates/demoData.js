// Sample content for ?demo=1 on a business page: fills every field so all sections can be reviewed
// without writing anything to the database (the DB is shared with the live site).
// ?demo=offer shows the temporary "special offer" image instead of the regular deals.

const FALLBACK = ['/ds/templates/sA.jpg', '/ds/covers/clothing.jpg', '/ds/covers/events.jpg', '/ds/templates/sB.jpg', '/ds/covers/judaica.jpg'];
// the business's own photos when it has some (more realistic than the illustrations), otherwise the illustrations
const pics = (b) => ((b?.image_urls || []).filter(Boolean).length ? b.image_urls.filter(Boolean) : FALLBACK);
const soon = (days) => new Date(Date.now() + days * 864e5).toISOString();
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString();

export function demoBusiness(b, mode) {
  const IMG = pics(b);
  return {
    ...b,
    name: 'מטריות הגשם של ירושלים',
    description: 'חנות המטריות הגדולה בירושלים: מגוון דגמים לכל המשפחה, תיקונים במקום ומשלוח עד הבית.',
    detailed_description: '<p>כבר 17 שנה אנחנו מוכרים ומתקנים מטריות. כל מטרייה נבדקת אצלנו לפני שהיא יוצאת מהחנות, ואנחנו נותנים אחריות מלאה לשנתיים.</p>',
    image_urls: IMG,
    hidden_image_urls: [],
    main_category: 'קניות, אופנה וטקסטיל',
    sub_category: 'מטריות ומעילי גשם',
    categories: ['מטריות', 'מעילי גשם', 'מטריות ילדים', 'מטריות גולף', 'קולקציית חורף'],
    locations: ['ארצי'],
    addresses: [{ address: 'רחוב יפו 120', city: 'ירושלים' }, { address: 'רחוב רבי עקיבא 80', city: 'בני ברק' }],
    phone_numbers: [{ number: '050-0000000', has_whatsapp: true }, { number: '02-0000000', has_whatsapp: false }],
    public_email: 'info@example.com',
    website_url: 'https://example.com',
    accept_contact_from_website: true,
    founded_year: new Date().getFullYear() - 17,
    opening_hours: {
      sunday: [{ open: '09:00', close: '18:00' }], monday: [{ open: '09:00', close: '18:00' }], tuesday: [{ open: '09:00', close: '18:00' }],
      wednesday: [{ open: '09:00', close: '18:00' }], thursday: [{ open: '09:00', close: '18:00' }], friday: [{ open: '09:00', close: '13:00' }], saturday: [],
    },
    audience_points: [
      { title: 'מחפשים מטרייה שתחזיק כל החורף', text: 'דגמים חזקים שעומדים ברוח ובגשם כבד' },
      { title: 'צריכים מתנה שימושית', text: 'אריזת מתנה וכרטיס ברכה בלי תוספת תשלום' },
      { title: 'רוצים לתקן ולא לזרוק', text: 'תיקון מוטות, ידיות ובד תוך יום' },
    ],
    advantages: [
      { title: 'איכות בלי פשרות', text: 'רק דגמים שבדקנו בעצמנו בחורף הירושלמי' },
      { title: 'שירות אישי ומהיר', text: 'עונים בוואטסאפ ומתאמים איסוף באותו יום' },
      { title: 'אחריות לשנתיים', text: 'נשבר? מתקנים או מחליפים, בלי שאלות' },
    ],
    process_steps: [
      { title: 'פונים אלינו', text: 'בטלפון, בוואטסאפ או בטופס' },
      { title: 'בוחרים דגם', text: 'בחנות או מהקטלוג' },
      { title: 'מקבלים הצעה', text: 'מחיר סופי, בלי הפתעות' },
      { title: 'משלוח עד הבית', text: 'תוך יומיים עסקים' },
    ],
    pdf_files: [{ url: '/ds/templates/pA.jpg', name: 'קטלוג החורף' }, { url: '/ds/templates/pB.jpg', name: 'מחירון' }],
    pdf_details: [{ url: '/ds/templates/pA.jpg', cover_url: '/ds/templates/pA.jpg', description: 'כל הדגמים, המידות והמחירים של עונת החורף במקום אחד.', highlights: ['מעל 80 דגמים', 'מחירים מעודכנים', 'טבלת מידות'] }],
    temporary_image_url: mode === 'offer' ? IMG[IMG.length - 1] : null,
    temporary_image_expiry_date: mode === 'offer' ? soon(10) : null,
    has_pending_changes: false,
  };
}

export function demoDeals(mode, b) {
  const IMG = pics(b);
  if (mode === 'offer') return [];
  return [
    { id: null, title: 'מבצע חורף על כל המטריות המשפחתיות', description: 'קונים שתי מטריות ומקבלים את השלישית במתנה, בכל הסניפים ובאתר.', included: 'שלוש מטריות איכותיות', suits: 'מתאים למשפחות גדולות', terms: 'עד גמר המלאי', image_url: IMG[1], kind: 'deal', ends_at: soon(5) },
    { id: null, title: 'קולקציית החורף החדשה הגיעה', description: 'דגמים חדשים בצבעים מיוחדים, גם לילדים.', included: 'מגוון של 30 דגמים', suits: 'לילדים ולמבוגרים', image_url: IMG[2], kind: 'new' },
  ];
}

export function demoProducts(b) {
  const IMG = pics(b);
  return [1, 2, 3, 4, 5, 6].map((i) => ({
    id: `demo-p${i}`,
    name: `מטרייה מתקפלת דגם ${i}`,
    description: 'חזקה ועמידה לרוח, עם פתיחה אוטומטית',
    image_url: IMG[i % IMG.length],
    price: 49 + i * 10,
    compare_at_price: i % 2 ? 99 + i * 10 : null,
    badge: i === 2 ? 'הכי נמכר' : '',
    kind: i === 6 ? 'service' : 'product',
    is_featured: i === 2,
    is_active: true,
  }));
}

export function demoReviews() {
  const names = ['משפחת כהן', 'רחל לוי', 'יוסף מזרחי', 'דבורה פרידמן', 'אברהם שטרן'];
  const texts = [
    'שירות מעולה, קיבלנו בדיוק מה שרצינו במחיר הוגן ובזמן.',
    'המטרייה החזיקה כל החורף, ממליצה בחום.',
    'תיקנו לי את המטרייה תוך שעה. יחס אישי ומקצועי.',
    'הזמנתי בוואטסאפ והגיע הביתה למחרת.',
    'מבחר ענק ומחירים טובים.',
  ];
  return names.map((n, i) => ({ id: `demo-r${i}`, display_name: n, rating: i === 3 ? 4 : 5, comment: texts[i], created_date: ago(3 + i * 9), business_owner_approved: true, admin_approved: true }));
}
