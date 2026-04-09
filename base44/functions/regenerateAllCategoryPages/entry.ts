import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const categoryInstructions = {
    'אינסטלציה': {
        tone: 'דחוף ומעשי',
        angle: 'התמקד בבעיות דחופות - דליפות, סתימות, כשלי שרברב בלילה. השתמש בשפה של פתרון מהיר ואמין.',
        keywords: 'אינסטלטור מוסמך, תיקון דחוף, שרברב זמין',
        businessAngle: 'לקוחות דחופים שמתקשרים ישר, ביקושים גבוהים, עבודה בכל שעות היממה'
    },
    'שרברב': {
        tone: 'דחוף ומעשי',
        angle: 'התמקד בבעיות דחופות - דליפות, סתימות. פתרון מהיר ואמין.',
        keywords: 'שרברב מוסמך, תיקון דחוף, שרברב זמין',
        businessAngle: 'לקוחות דחופים שמתקשרים ישר, ביקושים גבוהים בכל שעות היממה'
    },
    'חשמל': {
        tone: 'מקצועי ובטיחותי',
        angle: 'הדגש בטיחות וחשיבות חשמלאי מוסמך. דבר על סכנות חשמל, בדיקות תקופתיות.',
        keywords: 'חשמלאי מוסמך, בטיחות חשמלית, התקנת תאורה',
        businessAngle: 'לקוחות שמחפשים חשמלאי אמין ומוסמך, דרישה גבוהה לשיפוצים ובנייה חרדית'
    },
    'קייטרינג': {
        tone: 'חגיגי ומפתה',
        angle: 'דבר על אירועים מוצלחים, שמחות, ברית ובר מצווה. הדגש טעמים, מגוון, כשרות מהדרין.',
        keywords: 'קייטרינג כשר, אירועים, שמחות',
        businessAngle: 'עונת שמחות עמוסה, משפחות גדולות, צרכי כשרות מיוחדים'
    },
    'מסעדות': {
        tone: 'חם ומפתה',
        angle: 'דבר על חוויה קולינרית משפחתית, כשרות מהדרין, אווירה נעימה ותפריט מגוון. הדגש איכות המטבח ושירות אדיב.',
        keywords: 'מסעדה כשרה, אוכל כשר, מסעדה משפחתית, ארוחת שבת',
        businessAngle: 'משפחות שיוצאות לאכול בחוץ, אירועים קטנים, ביקוש קבוע לאוכל כשר לא בישול ביתי'
    },
    'בנייה ושיפוצים': {
        tone: 'אמין ויסודי',
        angle: 'דבר על הפיכת חלום לבית. הדגש איכות חומרים, אמינות לוחות זמנים, ניסיון.',
        keywords: 'שיפוץ דירה, קבלן אמין, בנייה איכותית',
        businessAngle: 'משפחות גדולות שצריכות להרחיב דירות, שוק פורח, לקוחות שסומכים על המלצות קהילתיות'
    },
    'שיפוצים': {
        tone: 'אמין ויסודי',
        angle: 'דבר על שינוי הבית לטובה. הדגש איכות, ניסיון ועמידה בלוחות זמנים.',
        keywords: 'שיפוץ דירה, קבלן שיפוצים, שיפוץ מטבח',
        businessAngle: 'משפחות שרוצות לשדרג את הבית, ביקוש גבוה לפני חגים, לקוחות שסומכים על המלצות'
    },
    'ניקיון': {
        tone: 'רענן ומעשי',
        angle: 'התמקד בתוצאה - בית נקי ומסודר, פינוי לפסח, ניקיון לפני שבת.',
        keywords: 'ניקיון הבית, ניקיון לפסח, עוזרת בית',
        businessAngle: 'ביקוש שבועי קבוע לניקיון לפני שבת, ניקיון פסח, אמהות עסוקות שצריכות עזרה'
    },
    'חינוך': {
        tone: 'חם ואמיתי',
        angle: 'דבר על השפעת מורה טוב על ילד. הדגש ניסיון, גישה, הבנת צרכי ילדי הקהילה.',
        keywords: 'שיעורים פרטיים, חינוך חרדי, מורה מוסמך',
        businessAngle: 'הורים שמחפשים מורה אמין לילדיהם, ביקוש גבוה לקראת בחינות'
    },
    'מזון': {
        tone: 'חם ומפתה',
        angle: 'דבר על אוכל ביתי, כשרות, טעמים מהבית. הדגש אמינות, כשרות מהדרין.',
        keywords: 'מזון כשר, אוכל ביתי, כשרות מהדרין',
        businessAngle: 'משפחות שאוכלות בחוץ, שוק עם ביקוש קבוע, לקוחות שמחפשים כשרות אמינה'
    },
    'בגדים': {
        tone: 'אלגנטי ומכבד',
        angle: 'דבר על צניעות, אלגנטיות ואיכות. הדגש הבנת צרכי הלבוש החרדי.',
        keywords: 'בגדים צנועים, אופנה חרדית, לבוש צנוע',
        businessAngle: 'לקוחות שמחפשים בגדים צנועים איכותיים, עונות שיא לפני חגים'
    },
    'עורך דין': {
        tone: 'רציני ומקצועי',
        angle: 'הדגש ניסיון, אמינות ושמירה על אינטרסי הלקוח. דבר על ליווי משפטי מלא.',
        keywords: 'עורך דין חרדי, ייעוץ משפטי, ליווי משפטי',
        businessAngle: 'לקוחות שצריכים ייעוץ משפטי אמין מאדם שמבין את הקהילה, עסקאות נדלן, ירושות, דיני משפחה'
    },
    'רפואה': {
        tone: 'מקצועי ואמין',
        angle: 'הדגש מקצועיות, ניסיון ורגישות לצרכי הקהילה החרדית.',
        keywords: 'רופא חרדי, רפואה פרטית, ייעוץ רפואי',
        businessAngle: 'לקוחות שמחפשים רופא שמבין את צרכי הקהילה, ביקוש גבוה לרפואה פרטית ומהירה'
    },
    'נדלן': {
        tone: 'אמין ומקצועי',
        angle: 'דבר על מציאת הבית המושלם בשכונה החרדית הנכונה. הדגש ידע מקומי ואמינות.',
        keywords: 'דירות למכירה, שכירות, נדלן חרדי',
        businessAngle: 'משפחות גדולות שמחפשות דירות מרווחות, ביקוש גבוה בשכונות חרדיות, לקוחות שסומכים על סוכן מהקהילה'
    },
    'הסעות': {
        tone: 'נוח ואמין',
        angle: 'הדגש נוחות, אמינות, ושמירה על זמן. דבר על הסעות לאירועים, שדה תעופה.',
        keywords: 'הסעות כשרות, מונית, הסעה לאירוע',
        businessAngle: 'משפחות שצריכות הסעה לשמחות, לשדה תעופה, ביקוש קבוע לנסיעות מרובות'
    },
    'גנרי': {
        tone: 'חברותי ומקצועי',
        angle: 'התמקד בקהילתיות ובאמינות של עסקים חרדיים.',
        keywords: 'עסק מומלץ, שירות איכותי, קהילה חרדית',
        businessAngle: 'קהל ממוקד שסומך על המלצות קהילתיות, חשיפה ישירה לאלפי משפחות'
    }
};

async function generatePage(base44, page) {
    const { category, city, slug, id } = page;

    const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true });
    const matchingBusinesses = businesses.filter(b => {
        const hasCategory = (b.categories || []).some(c => c === category) || b.main_category === category;
        const hasCity = (b.locations || []).some(l => l === city) || city === 'ארצי';
        return hasCategory && hasCity;
    });
    const businessCount = matchingBusinesses.length;
    const businessNames = matchingBusinesses.slice(0, 5).map(b => b.name).join(', ');

    const instrKey = Object.keys(categoryInstructions).find(k => category.includes(k)) || 'גנרי';
    const instr = categoryInstructions[instrKey];

    const prompt = `אתה כותב תוכן SEO בעברית לדף אינטרנט של פלטפורמת עסקים חרדית "פרסום המונים".
הדף: קטגוריה "${category}" בעיר "${city}". עסקים קיימים: ${businessCount}. ${businessNames ? `דוגמאות: ${businessNames}.` : ''}

הוראות לקטגוריה "${category}": טון: ${instr.tone}. גישה: ${instr.angle}. מילות מפתח: ${instr.keywords}.

חשוב מאוד: הכיתובים חייבים לשקף את האופי הייחודי של "${category}" — לא לכתוב בצורה גנרית.

החזר JSON עם המבנה:
{
  "h1_title": "כותרת H1 ייחודית ל${category} ב${city} (עד 60 תווים)",
  "meta_title": "כותרת meta לSEO (עד 60 תווים)",
  "meta_description": "תיאור meta בשפה של ${category} (עד 160 תווים)",
  "intro_paragraph": "פסקת פתיחה 3-4 משפטים בטון ${instr.tone} למי שמחפש ${category} ב${city}",
  "why_section_title": "כותרת ייחודית לסעיף יתרונות",
  "why_section_text": "2-3 משפטים בגישת: ${instr.angle}",
  "join_cta_text": "קריאה לפעולה לבעלי עסקי ${category} ב${city}",
  "business_join_headline": "כותרת מושכת לבעל עסק ${category} שמוזמן להצטרף (עד 60 תווים)",
  "business_join_subtext": "2-3 משפטים לבעל עסק ${category}: מה הוא מרוויח — ${instr.businessAngle}",
  "business_join_benefits": ["יתרון ספציפי 1 לעסק ${category}", "יתרון 2", "יתרון 3"],
  "faq_items": [
    {"question": "שאלה ספציפית לתחום ${category} ב${city}", "answer": "תשובה מפורטת"},
    {"question": "שאלה שניה", "answer": "תשובה"},
    {"question": "שאלה שלישית", "answer": "תשובה"}
  ]
}`;

    const aiResult = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
            type: "object",
            properties: {
                h1_title: { type: "string" },
                meta_title: { type: "string" },
                meta_description: { type: "string" },
                intro_paragraph: { type: "string" },
                why_section_title: { type: "string" },
                why_section_text: { type: "string" },
                join_cta_text: { type: "string" },
                business_join_headline: { type: "string" },
                business_join_subtext: { type: "string" },
                business_join_benefits: { type: "array", items: { type: "string" } },
                faq_items: { type: "array", items: { type: "object", properties: { question: { type: "string" }, answer: { type: "string" } } } }
            }
        }
    });

    const updateData = {
        h1_title: aiResult.h1_title || `${category} ב${city}`,
        meta_title: aiResult.meta_title || `${category} ב${city} | פרסום המונים`,
        meta_description: aiResult.meta_description || '',
        intro_paragraph: aiResult.intro_paragraph || '',
        why_section_title: aiResult.why_section_title || '',
        why_section_text: aiResult.why_section_text || '',
        join_cta_text: aiResult.join_cta_text || '',
        business_join_headline: aiResult.business_join_headline || `הצטרף כ${category} ב${city}`,
        business_join_subtext: aiResult.business_join_subtext || '',
        business_join_benefits: aiResult.business_join_benefits || [],
        faq_items: aiResult.faq_items || [],
        business_count: businessCount,
        is_generated: true
    };

    await base44.asServiceRole.entities.CategoryCityPage.update(id, updateData);
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        // Allow scheduled automations (no user) or admin users
        const user = await base44.auth.me();
        if (user !== null && user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const pages = await base44.asServiceRole.entities.CategoryCityPage.list();
        const results = { success: 0, failed: 0, errors: [] };

        for (const page of pages) {
            try {
                await generatePage(base44, page);
                results.success++;
                await new Promise(r => setTimeout(r, 300));
            } catch (err) {
                results.failed++;
                results.errors.push(`${page.category}-${page.city}: ${err.message}`);
            }
        }

        return Response.json({ done: true, total: pages.length, ...results });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});