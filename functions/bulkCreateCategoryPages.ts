import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

// כל הערים והשכונות מהתפריט
const CITY_NEIGHBORHOODS = {
    'ירושלים': ['מאה שערים','גאולה','בית ישראל','הבוכרים','מקור ברוך','סנהדריה','סנהדריה מורחבת','רוממה','הר נוף','רמת שלמה','שמואל הנביא','בית וגן','נווה יעקב','קריית בעלז','קריית צאנז ירושלים','גבעת שאול','רמת אשכול','מעלות דפנה','גבעת המבתר','רמות','קריית משה ירושלים','קריית מטרסדורף'],
    'בני ברק': ['רמת אלחנן','קריית הרצוג','פרדס כץ','שיכון ו','שיכון ג',"קריית ויז'ניץ",'קריית נדבורנה'],
    'בית שמש': ['רמת בית שמש א','רמת בית שמש ב','רמת בית שמש ג','רמת בית שמש ד','רמת בית שמש ה','חפציבה','הקריה החרדית'],
    'מודיעין עילית': ['קריית ספר','ברכפלד','אחוזת ברכפלד'],
    'ביתר עילית': ['גבעה A','גבעה B','גבעה C','גבעה D'],
    'אלעד': ['מרכז העיר אלעד','נוף איילון','שער העיר'],
    'רכסים': ['רכסים מרכז','שכונת הפרחים'],
    'עמנואל': ['עמנואל מרכז','נווה אורנים'],
    'קריית יערים': ['טלז סטון מרכז'],
    'תפרח': ['תפרח מרכז'],
    'אשדוד': ['רובע ג','רובע ז','רובע ח','רובע יג'],
    'פתח תקווה': ['הדר גנים','עמישב'],
    'נתניה': ['קריית צאנז נתניה','רמת אפרים','קריית נורדאו'],
    'חיפה': ['הדר חיפה','נווה שאנן חיפה'],
    'צפת': ['קריית חב"ד צפת','כנען'],
    'טבריה': ['קריית שמואל טבריה'],
    'נתיבות': ['נווה שרון','נווה נוי'],
    'אופקים': ['שפירא','מישור הגפן'],
    'אשקלון': ['ברנע'],
    'קריית גת': ['כרמי גת'],
    'רחובות': ['קריית משה רחובות'],
    'רמלה': ['קריית האמנים','שכונת גני דן'],
    'לוד': ['רמת אשכול לוד','גני איילון'],
    'בית שאן': ['קריית רבין'],
    'ערד': ['רננים','חלמיש'],
    'חריש': ['הפרחים חריש','אבני חן'],
    'גבעת זאב': ['גבעת זאב מרכז','אגוז'],
    'קריית מלאכי': ['קריית שמואל קריית מלאכי'],
    'קריית שמונה': ['קריית יוסף'],
    'חדרה': ['גבעת אולגה'],
    'רעננה': ['קריית שרת רעננה'],
    'כפר סבא': ['שכונת עליה'],
    'הרצליה': ['נווה ישראל'],
    'תל אביב - יפו': ['נווה שאנן תל אביב','יד אליהו'],
    'בת ים': ['רמת הנשיא'],
    'חולון': ['קריית שרת חולון'],
    'ראשון לציון': ['רמת אליהו'],
    'רמת גן': ['שכונת הבילויים'],
    'גבעתיים': ['גבעת רמב"ם'],
    'פרדס חנה': ['נווה אשר'],
    'זכרון יעקב': ['שכונת מול היקב'],
    'טירת כרמל': ['גלי כרמל'],
    'נהריה': ['עין שרה'],
    'עפולה': ['עפולה עילית'],
    'נצרת עילית': ['הר יונה'],
    'דימונה': ['שכונת השחר'],
    'שדרות': ['שכונת האחוזה'],
    'אילת': ['שחמון'],
    'גני מודיעין': ['גני מודיעין מרכז'],
    'כוכב יעקב': ['כוכב יעקב מרכז'],
    'כפר חב"ד': ['כפר חב"ד א','כפר חב"ד ב'],
    'יד בנימין': ['יד בנימין מרכז'],
    'מירון': ['מירון מרכז'],
    'עמוקה': ['עמוקה מרכז'],
    'יסוד המעלה': ['יסוד המעלה מרכז'],
    'יבנאל': ['יבנאל המושבה'],
};

const MAIN_CITIES = ['ירושלים','בני ברק','בית שמש','מודיעין עילית','ביתר עילית','אלעד','רכסים','עמנואל','קריית יערים','תפרח','אשדוד','פתח תקווה','נתניה','חיפה','צפת','טבריה','נתיבות','אופקים','אשקלון','קריית גת','רחובות','רמלה','לוד','בית שאן','ערד','יבנאל','חריש','גבעת זאב','קריית מלאכי','קריית שמונה','חדרה','רעננה','כפר סבא','הרצליה','תל אביב - יפו','בת ים','חולון','ראשון לציון','רמת גן','גבעתיים','פרדס חנה','זכרון יעקב','טירת כרמל','נהריה','עפולה','נצרת עילית','דימונה','שדרות','אילת','גני מודיעין','כוכב יעקב','כפר חב"ד','יד בנימין','מירון','עמוקה','יסוד המעלה'];

function makeSlug(category, city, neighborhood = null) {
    const location = neighborhood ? `${city}-${neighborhood}` : city;
    return `${category}-${location}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await req.json().catch(() => ({}));
        const batchSize = body.batch_size || 20; // כמה ליצור בקריאה אחת
        const offset = body.offset || 0; // מאיפה להתחיל

        // קח קטגוריות מה-DB
        const categories = await base44.asServiceRole.entities.Category.list();
        const categoryNames = categories.map(c => c.name).filter(Boolean);

        if (categoryNames.length === 0) {
            return Response.json({ error: 'No categories found in DB' }, { status: 400 });
        }

        // בנה את כל הקומבינציות: עיר ראשית + שכונות תחתיה
        const allCombos = [];
        for (const cat of categoryNames) {
            for (const city of MAIN_CITIES) {
                // עמוד לעיר עצמה
                allCombos.push({ category: cat, city, neighborhood: null });
                // עמוד לכל שכונה תחת אותה עיר
                const hoods = CITY_NEIGHBORHOODS[city] || [];
                for (const hood of hoods) {
                    allCombos.push({ category: cat, city, neighborhood: hood });
                }
            }
        }

        const total = allCombos.length;
        const batch = allCombos.slice(offset, offset + batchSize);

        // ספור כמה כבר קיימים - אם offset > total_existing אז הכל חדש
        const existingCount = await base44.asServiceRole.entities.CategoryCityPage.filter({})
            .then(r => r.length).catch(() => 0);
        
        // טען slugs קיימים רק אם יש פחות מ-10000 (כדי לא להחריג בזיכרון)
        const existingSlugs = new Set();
        if (existingCount < 10000) {
            const pages1 = await base44.asServiceRole.entities.CategoryCityPage.list('-created_date', 5000);
            pages1.forEach(p => existingSlugs.add(p.slug));
            if (existingCount > 5000) {
                const pages2 = await base44.asServiceRole.entities.CategoryCityPage.list('created_date', 5000);
                pages2.forEach(p => existingSlugs.add(p.slug));
            }
        }

        let created = 0;
        let skipped = 0;
        const errors = [];

        // בנה רשימה של מה צריך ליצור
        const toCreate = [];
        for (const { category, city, neighborhood } of batch) {
            const slug = makeSlug(category, city, neighborhood);
            if (existingSlugs.has(slug)) {
                skipped++;
            } else {
                const displayLocation = neighborhood ? `${city} / ${neighborhood}` : city;
                toCreate.push({
                    category,
                    city,
                    ...(neighborhood ? { neighborhood } : {}),
                    slug,
                    h1_title: `${category} ב${neighborhood || city}`,
                    meta_title: `${category} ב${neighborhood || city} | פרסום המונים`,
                    meta_description: `מצא את הטוב ביותר ב${category} ב${neighborhood || city}. רשימת עסקים מומלצים מהקהילה החרדית.`,
                    intro_paragraph: '',
                    why_section_title: '',
                    why_section_text: '',
                    join_cta_text: '',
                    business_join_headline: '',
                    business_join_subtext: '',
                    business_join_benefits: [],
                    faq_items: [],
                    business_count: 0,
                    is_generated: false
                });
                existingSlugs.add(slug);
            }
        }

        // שלח ב-bulkCreate בחתיכות של 50
        const CHUNK = 50;
        for (let i = 0; i < toCreate.length; i += CHUNK) {
            const chunk = toCreate.slice(i, i + CHUNK);
            try {
                await base44.asServiceRole.entities.CategoryCityPage.bulkCreate(chunk);
                created += chunk.length;
            } catch (err) {
                errors.push(`chunk ${i}: ${err.message}`);
            }
            await new Promise(r => setTimeout(r, 500));
        }

        const nextOffset = offset + batchSize;
        const hasMore = nextOffset < total;

        return Response.json({
            done: !hasMore,
            total_combos: total,
            current_offset: offset,
            next_offset: hasMore ? nextOffset : null,
            batch_processed: batch.length,
            created,
            skipped,
            errors: errors.slice(0, 10)
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});