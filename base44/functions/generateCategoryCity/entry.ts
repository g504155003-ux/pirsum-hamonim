import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';
import { isAdminOrService } from '../../shared/authGuards.ts';

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);

        // אבטחה: יצירת דפי SEO כרוכה בקריאות LLM — מותרת רק למנהל מחובר או לזהות שירות פנימית
        // (הפונקציה מופעלת גם אוטומטית מ-onBusinessCreated בעת יצירת עסק, בזהות שירות).
        if (!(await isAdminOrService(base44))) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { category, city, force_regenerate } = await req.json();

        if (!category || !city) {
            return Response.json({ error: 'category and city are required' }, { status: 400 });
        }

        const slug = `${category}-${city}`
            .trim()
            .replace(/\s+/g, '-')
            .replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');

        // Check if already exists
        const existing = await base44.asServiceRole.entities.CategoryCityPage.filter({ slug });
        if (existing && existing.length > 0 && !force_regenerate) {
            return Response.json({ success: true, page: existing[0], already_existed: true });
        }

        // Count businesses in this category+city combo
        const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true });
        const matchingBusinesses = businesses.filter(b => {
            const hasCategory = (b.categories || []).some(c => c === category) || b.main_category === category;
            const hasCity = (b.locations || []).some(l => l === city) || city === 'ארצי';
            return hasCategory && hasCity;
        });

        const businessCount = matchingBusinesses.length;
        const businessNames = matchingBusinesses.slice(0, 5).map(b => b.name).join(', ');

        // Category-specific tone and angle instructions
        const categoryInstructions = {
            'אינסטלציה': { tone: 'דחוף ומעשי', angle: 'התמקד בבעיות דחופות - דליפות, סתימות, כשלי שרברב בלילה. שפה של פתרון מהיר ואמין.', keywords: 'אינסטלטור מוסמך, תיקון דחוף, שרברב זמין', businessAngle: 'לקוחות דחופים שמתקשרים ישר, ביקושים גבוהים, עבודה בכל שעות היממה' },
            'שרברב': { tone: 'דחוף ומעשי', angle: 'התמקד בבעיות דחופות - דליפות, סתימות. פתרון מהיר ואמין.', keywords: 'שרברב מוסמך, תיקון דחוף, שרברב זמין', businessAngle: 'לקוחות דחופים שמתקשרים ישר, ביקושים גבוהים בכל שעות היממה' },
            'חשמל': { tone: 'מקצועי ובטיחותי', angle: 'הדגש בטיחות וחשמלאי מוסמך. דבר על סכנות חשמל, בדיקות תקופתיות.', keywords: 'חשמלאי מוסמך, בטיחות חשמלית, התקנת תאורה', businessAngle: 'לקוחות שמחפשים חשמלאי אמין, דרישה גבוהה לשיפוצים ובנייה חרדית' },
            'קייטרינג': { tone: 'חגיגי ומפתה', angle: 'דבר על אירועים מוצלחים, שמחות, ברית ובר מצווה. הדגש טעמים, כשרות מהדרין.', keywords: 'קייטרינג כשר, אירועים, שמחות', businessAngle: 'עונת שמחות עמוסה, משפחות גדולות, צרכי כשרות מיוחדים' },
            'מסעדות': { tone: 'חם ומפתה', angle: 'דבר על חוויה קולינרית משפחתית, כשרות מהדרין, אווירה נעימה ותפריט מגוון.', keywords: 'מסעדה כשרה, אוכל כשר, מסעדה משפחתית', businessAngle: 'משפחות שיוצאות לאכול בחוץ, אירועים קטנים, ביקוש קבוע לאוכל כשר' },
            'בנייה': { tone: 'אמין ויסודי', angle: 'דבר על הפיכת חלום לבית. הדגש איכות חומרים, אמינות לוחות זמנים.', keywords: 'שיפוץ דירה, קבלן אמין, בנייה איכותית', businessAngle: 'משפחות גדולות שצריכות להרחיב דירות, שוק פורח' },
            'שיפוצים': { tone: 'אמין ויסודי', angle: 'דבר על שינוי הבית לטובה. הדגש איכות, ניסיון ועמידה בלוחות זמנים.', keywords: 'שיפוץ דירה, קבלן שיפוצים, שיפוץ מטבח', businessAngle: 'משפחות שרוצות לשדרג את הבית, ביקוש גבוה לפני חגים' },
            'ניקיון': { tone: 'רענן ומעשי', angle: 'התמקד בתוצאה - בית נקי, פינוי לפסח, ניקיון לפני שבת.', keywords: 'ניקיון הבית, ניקיון לפסח, עוזרת בית', businessAngle: 'ביקוש שבועי קבוע לפני שבת, ניקיון פסח, אמהות עסוקות' },
            'חינוך': { tone: 'חם ואמיתי', angle: 'דבר על השפעת מורה טוב. הדגש ניסיון, גישה, הבנת צרכי ילדי הקהילה.', keywords: 'שיעורים פרטיים, חינוך חרדי, מורה מוסמך', businessAngle: 'הורים שמחפשים מורה אמין, ביקוש גבוה לקראת בחינות' },
            'מזון': { tone: 'חם ומפתה', angle: 'דבר על אוכל ביתי, כשרות, טעמים מהבית. הדגש כשרות מהדרין.', keywords: 'מזון כשר, אוכל ביתי, כשרות מהדרין', businessAngle: 'משפחות שאוכלות בחוץ, שוק עם ביקוש קבוע' },
            'בגדים': { tone: 'אלגנטי ומכבד', angle: 'דבר על צניעות, אלגנטיות ואיכות. הדגש הבנת צרכי הלבוש החרדי.', keywords: 'בגדים צנועים, אופנה חרדית, לבוש צנוע', businessAngle: 'לקוחות שמחפשים בגדים צנועים איכותיים, עונות שיא לפני חגים' },
            'עורך דין': { tone: 'רציני ומקצועי', angle: 'הדגש ניסיון, אמינות ושמירה על אינטרסי הלקוח.', keywords: 'עורך דין חרדי, ייעוץ משפטי', businessAngle: 'לקוחות שצריכים ייעוץ משפטי מאדם שמבין את הקהילה' },
            'רפואה': { tone: 'מקצועי ואמין', angle: 'הדגש מקצועיות, ניסיון ורגישות לצרכי הקהילה.', keywords: 'רופא חרדי, רפואה פרטית', businessAngle: 'לקוחות שמחפשים רופא שמבין את הקהילה, ביקוש גבוה לרפואה פרטית' },
            'נדלן': { tone: 'אמין ומקצועי', angle: 'דבר על מציאת הבית המושלם בשכונה הנכונה. הדגש ידע מקומי.', keywords: 'דירות למכירה, שכירות, נדלן חרדי', businessAngle: 'משפחות גדולות שמחפשות דירות מרווחות, ביקוש גבוה בשכונות חרדיות' },
            'הסעות': { tone: 'נוח ואמין', angle: 'הדגש נוחות, אמינות ושמירה על זמן.', keywords: 'הסעות כשרות, מונית, הסעה לאירוע', businessAngle: 'משפחות שצריכות הסעה לשמחות ולשדה תעופה' },
        };

        // Find best matching instruction — exact match first, then partial
        const instrKey = Object.keys(categoryInstructions).find(k => k === category)
            || Object.keys(categoryInstructions).find(k => category.includes(k) || k.includes(category))
            || 'גנרי';
        const instr = categoryInstructions[instrKey] || {
            tone: 'חברותי ומקצועי',
            angle: `התמקד בצרכים הייחודיים של לקוחות ${category} בקהילה החרדית.`,
            keywords: `${category}, שירות מקצועי, קהילה חרדית`,
            businessAngle: `לקוחות שמחפשים ${category} אמין בקהילה החרדית`
        };

        // Generate unique AI content
        const prompt = `
אתה כותב תוכן SEO בעברית לדף אינטרנט של פלטפורמת עסקים חרדית בשם "פרסום המונים".

הדף הוא עבור: קטגוריה "${category}" בעיר "${city}".
מספר עסקים קיימים: ${businessCount}.
${businessNames ? `דוגמאות לעסקים: ${businessNames}.` : ''}

--- הוראות ספציפיות לקטגוריה "${category}" ---
טון כתיבה: ${instr.tone}
זווית וגישה: ${instr.angle}
מילות מפתח לשילוב: ${instr.keywords}
---

חשוב מאוד: הכיתובים חייבים לשקף את האופי הייחודי של הקטגוריה "${category}" — לא לכתוב בצורה גנרית שמתאימה לכל קטגוריה. 
המבקר צריך לחוש שהדף נכתב ספציפית עבור "${category}" ב"${city}".

החזר JSON תקני בלבד (ללא markdown), עם המבנה הזה:
{
  "h1_title": "כותרת H1 ייחודית ומושכת המשקפת את אופי ${category} (עד 60 תווים)",
  "meta_title": "כותרת meta ייחודית לSEO (עד 60 תווים)",
  "meta_description": "תיאור meta ייחודי שמדבר בשפה של ${category} (עד 160 תווים)",
  "intro_paragraph": "פסקת פתיחה של 3-4 משפטים בטון ${instr.tone} שמדברת ישירות לאדם שמחפש ${category} ב${city}",
  "why_section_title": "כותרת ייחודית לסעיף יתרונות - שונה לגמרי מ'למה לבחור'",
  "why_section_text": "טקסט של 2-3 משפטים בגישת: ${instr.angle}",
  "join_cta_text": "קריאה לפעולה לבעלי עסקי ${category} ב${city} - בטון ${instr.tone}",
  "business_join_headline": "כותרת מושכת לבעל עסק ${category} שמוזמן להצטרף - למה כדאי לו עכשיו? (עד 60 תווים)",
  "business_join_subtext": "2-3 משפטים שמסבירים לבעל עסק ${category} מה הוא מרוויח: לקוחות חרדיים ממוקדים, ${instr.businessAngle}",
  "business_join_benefits": [
    "יתרון ספציפי 1 לעסק ${category} בפלטפורמה - קצר ומוחשי",
    "יתרון ספציפי 2",
    "יתרון ספציפי 3"
  ],
  "faq_items": [
    {"question": "שאלה ספציפית לתחום ${category} ב${city}", "answer": "תשובה מפורטת"},
    {"question": "שאלה שניה ספציפית לתחום", "answer": "תשובה"},
    {"question": "שאלה שלישית", "answer": "תשובה"}
  ]
}
`;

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
                    faq_items: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                question: { type: "string" },
                                answer: { type: "string" }
                            }
                        }
                    }
                }
            }
        });

        const pageData = {
            category,
            city,
            slug,
            h1_title: aiResult.h1_title || `${category} ב${city}`,
            meta_title: aiResult.meta_title || `${category} ב${city} | פרסום המונים`,
            meta_description: aiResult.meta_description || `מצא את הטוב ביותר ב${category} ב${city}`,
            intro_paragraph: aiResult.intro_paragraph || '',
            why_section_title: aiResult.why_section_title || 'למה לבחור אצלנו',
            why_section_text: aiResult.why_section_text || '',
            join_cta_text: aiResult.join_cta_text || `הצטרף אלינו כ${category} ב${city}`,
            business_join_headline: aiResult.business_join_headline || `יש לך עסק ${category} ב${city}? הצטרף עכשיו`,
            business_join_subtext: aiResult.business_join_subtext || `הגע ללקוחות חרדיים שמחפשים בדיוק את השירות שלך ב${city}`,
            business_join_benefits: aiResult.business_join_benefits || [],
            faq_items: aiResult.faq_items || [],
            business_count: businessCount,
            is_generated: true
        };

        let savedPage;
        if (existing && existing.length > 0) {
            savedPage = await base44.asServiceRole.entities.CategoryCityPage.update(existing[0].id, pageData);
        } else {
            savedPage = await base44.asServiceRole.entities.CategoryCityPage.create(pageData);
        }

        return Response.json({ success: true, page: savedPage });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});