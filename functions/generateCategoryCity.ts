import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);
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
            'אינסטלציה': {
                tone: 'דחוף ומעשי',
                angle: 'התמקד בבעיות דחופות - דליפות, סתימות, כשלי שרברב בלילה. השתמש בשפה של פתרון מהיר ואמין. הדגש זמינות ומהירות תגובה.',
                keywords: 'אינסטלטור מוסמך, תיקון דחוף, שרברב זמין, בעיות אינסטלציה'
            },
            'חשמל': {
                tone: 'מקצועי ובטיחותי',
                angle: 'הדגש בטיחות וחשיבות חשמלאי מוסמך. דבר על סכנות חשמל, בדיקות תקופתיות, התקנות חדשות. שפה רצינית ואחראית.',
                keywords: 'חשמלאי מוסמך, בטיחות חשמלית, התקנת תאורה, לוח חשמל'
            },
            'קייטרינג': {
                tone: 'חגיגי ומפתה',
                angle: 'דבר על אירועים מוצלחים, שמחות, ברית ובר מצווה. הדגש טעמים, מגוון, כשרות מהדרין. צייר תמונה של שמחה ואוכל טוב.',
                keywords: 'קייטרינג כשר, אירועים, שמחות, מנות מגוונות'
            },
            'בנייה ושיפוצים': {
                tone: 'אמין ויסודי',
                angle: 'דבר על הפיכת חלום לבית. הדגש איכות חומרים, אמינות לוחות זמנים, ניסיון. גע בנושא של ביטחון ושקט נפשי בבחירת קבלן.',
                keywords: 'שיפוץ דירה, קבלן אמין, בנייה איכותית, שדרוג הבית'
            },
            'ניקיון': {
                tone: 'רענן ומעשי',
                angle: 'התמקד בתוצאה - בית נקי ומסודר, פינוי לפסח, ניקיון לפני שבת. דבר על שקט נפשי ופנאי שמתפנה. טון חיובי ומרענן.',
                keywords: 'ניקיון הבית, ניקיון לפסח, עוזרת בית, בית נקי'
            },
            'גנרי': {
                tone: 'חברותי ומקצועי',
                angle: 'התמקד בקהילתיות ובאמינות של עסקים חרדיים. הדגש ניסיון, המלצות ואמון הקהילה.',
                keywords: 'עסק מומלץ, שירות איכותי, קהילה חרדית'
            }
        };

        // Find best matching instruction
        const instrKey = Object.keys(categoryInstructions).find(k => category.includes(k)) || 'גנרי';
        const instr = categoryInstructions[instrKey];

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