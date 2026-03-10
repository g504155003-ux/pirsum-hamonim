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

        // Generate unique AI content
        const prompt = `
אתה כותב תוכן SEO בעברית לדף אינטרנט של פלטפורמת עסקים חרדית בשם "פרסום המונים".

הדף הוא עבור: קטגוריה "${category}" בעיר "${city}".
מספר עסקים קיימים: ${businessCount}.
${businessNames ? `דוגמאות לעסקים: ${businessNames}.` : ''}

צור תוכן ייחודי לחלוטין, שונה מכל דף אחר. השתמש בסגנון כתיבה שמשתנה - לפעמים רשמי, לפעמים חברותי, לפעמים מקצועי.
הכיתוב צריך להתאים לאופי של הקטגוריה "${category}" ולאופי המיוחד של "${city}".

החזר JSON תקני בלבד (ללא markdown), עם המבנה הזה:
{
  "h1_title": "כותרת H1 ייחודית ומושכת (עד 60 תווים)",
  "meta_title": "כותרת meta ייחודית לSEO (עד 60 תווים)",
  "meta_description": "תיאור meta ייחודי (עד 160 תווים)",
  "intro_paragraph": "פסקת פתיחה ייחודית ומושכת של 3-4 משפטים שמספרת על הקטגוריה בעיר בצורה שונה לגמרי מדפים אחרים",
  "why_section_title": "כותרת ייחודית לסעיף 'למה לבחור' (שונה מ'למה לבחור')",
  "why_section_text": "טקסט ייחודי של 2-3 משפטים",
  "join_cta_text": "קריאה לפעולה ייחודית לבעלי עסקים בתחום ${category} ב${city} להצטרף לפלטפורמה",
  "faq_items": [
    {"question": "שאלה ייחודית ורלוונטית לקטגוריה ולעיר", "answer": "תשובה מפורטת"},
    {"question": "שאלה שניה", "answer": "תשובה"},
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