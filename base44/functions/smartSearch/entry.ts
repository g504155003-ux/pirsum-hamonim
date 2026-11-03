import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

const isBusinessActiveSubscription = (business) => {
    if (!business?.is_active) return false;
    let end = null;
    if (business.publishing_end_date) end = new Date(business.publishing_end_date);
    if ((!end || isNaN(end.getTime())) && business.payment_plan === 'premium' &&
        business.payment_status === 'paid' && business.payment_date && business.payment_months) {
        end = new Date(business.payment_date);
        end.setMonth(end.getMonth() + Number(business.payment_months));
    }
    if ((!end || isNaN(end.getTime())) && business.current_month_start_date) {
        const start = new Date(business.current_month_start_date);
        const earned = (business.recipients_history || []).filter(r =>
            r?.sent_date && new Date(r.sent_date) >= start).length;
        end = addDays(start, Math.floor(earned / 7) * 30 + 1);
    }
    return !!end && !isNaN(end.getTime()) && differenceInDays(end, new Date()) > 0;
};

// Explicit allowlist: never disclose administrative, owner, verification, payment or security fields.
const toPublicBusiness = b => ({
    id: b.id, name: b.name, description: b.description,
    categories: b.categories || [], main_category: b.main_category,
    sub_category: b.sub_category, locations: b.locations || [],
    image_urls: b.image_urls || [], phone_numbers: b.phone_numbers || [],
    website_url: b.website_url || '',
    publishing_end_date: b.publishing_end_date || null,
    match_reason: b.match_reason || ''
});
const escapeSearch = v => String(v || '').toLowerCase().replace(/<[^>]*>/g, ' ').trim();

// חילוץ טקסט מתוך קונפיגורציית דף הנחיתה האישי (JSON blocks) לצורך חיפוש
const extractLandingText = (configStr) => {
    if (!configStr) return '';
    try {
        const cfg = typeof configStr === 'string' ? JSON.parse(configStr) : configStr;
        if (!cfg || !Array.isArray(cfg.blocks)) return '';
        return cfg.blocks.map(b => {
            if (!b) return '';
            const parts = [];
            const data = b.data || {};
            for (const v of Object.values(data)) {
                if (typeof v === 'string') {
                    parts.push(v);
                } else if (Array.isArray(v)) {
                    parts.push(v.map(x => {
                        if (typeof x === 'string') return x;
                        if (x && typeof x === 'object') return x.text || x.content || x.label || x.title || '';
                        return '';
                    }).join(' '));
                }
            }
            return parts.join(' ');
        }).join(' ');
    } catch {
        return '';
    }
};

export default async function(req) {
    try {
        const base44 = createClientFromRequest(req);
        const { query } = await req.json();

        if (!query) {
            return Response.json({ results: [], contentResults: [], keywords: [] });
        }

        const [allActiveBusinesses, indices, recommendations, seoPages, categoryCityPages, llmRes] = await Promise.all([
            base44.asServiceRole.entities.Business.filter({ is_active: true }, undefined, 1000),
            base44.entities.BusinessSearchIndex.filter({}, undefined, 1000),
            base44.entities.Recommendation.filter({ admin_approved: true }, undefined, 1000),
            base44.entities.BusinessSeoPage.filter({ is_active: true }, undefined, 1000),
            base44.entities.CategoryCityPage.filter({}, undefined, 1000),
            base44.asServiceRole.integrations.Core.InvokeLLM({
                prompt: `
                    User Query: "${query}"
                    Task: Generate 20-30 precise Hebrew keywords to find relevant businesses. This is a business directory for the Orthodox Jewish community in Israel and worldwide.
                    
                    Guidelines:
                    1. Focus on the *intent* (e.g., "design ad" -> גרפיקה, עיצוב, מיתוג, פרסום, מדיה).
                    2. Include synonyms, related professions, Hebrew and English variations.
                    3. GEOGRAPHIC EXPANSION (critical): If a city/region is mentioned, always expand to all related terms:
                       - "ניו יורק" / "New York" / "NY" → also add: ארצות הברית, אמריקה, USA, ניו יורק, בורו פארק, בני ברק של אמריקה, וילאמסבורג, מונסי, לייקווד
                       - "לונדון" → also add: אנגליה, בריטניה, UK, גולדרס גרין
                       - "בני ברק" → also add: גוש דן, מרכז, רמת גן, פתח תקווה
                       - "ירושלים" → also add: בית שמש, מודיעין עילית, בירה
                       - Any city → also add the country/region/district it belongs to
                    4. SEMANTIC EXPANSION: Expand concepts to related services:
                       - "קייטרינג" → also add: אירועים, שמחות, בר מצווה, חתונה, אוכל, הכנת מזון
                       - "רואה חשבון" → also add: מיסים, ביקורת, חשבונאות, כספים, הנהלת חשבונות
                       - "גרפיקה" → also add: עיצוב, מיתוג, לוגו, פרסום, דפוס, ברושורים
                    5. If query is in English, add Hebrew equivalents and vice versa.
                    6. IMPORTANT: Return ONLY the JSON object.

                    Output JSON: { "keywords": ["word1", "word2"], "expanded_query": "enriched search string" }
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } },
                        expanded_query: { type: "string" }
                    }
                }
            }).catch(err => {
                console.warn("LLM failed, using fallback:", err);
                return { keywords: query.split(/\s+/) };
            })
        ]);

        let keywords = [query];
        if (llmRes && llmRes.keywords) {
            const filteredKw = llmRes.keywords.filter(k => k.length > 1);
            keywords = [...new Set([...keywords, ...filteredKw])];
        }
        console.log("Search Keywords (Smart):", keywords);

        const activeBusinesses = (allActiveBusinesses || []).filter(isBusinessActiveSubscription);
        const activeBusinessIds = new Set(activeBusinesses.map(b => b.id));

        const indexMap = new Map();
        if (indices) {
            indices.forEach(idx => indexMap.set(idx.business_id, idx));
        }

        // טקסט המלצות מצטבר לפי עסק
        const recsByBusiness = new Map();
        if (recommendations) {
            recommendations.forEach(r => {
                if (!r.business_id) return;
                const arr = recsByBusiness.get(r.business_id) || [];
                if (r.comment) arr.push(r.comment);
                recsByBusiness.set(r.business_id, arr);
            });
        }

        // ניקוד כל העסקים הפעילים — חיפוש עומק על כל שדות העסק
        const scored = activeBusinesses.map(business => {
            let score = 0;
            const idx = indexMap.get(business.id);

            const name = (business.name || '').toLowerCase();
            const description = (business.description || '').toLowerCase();
            const detailedDescription = (business.detailed_description || '').toLowerCase();
            const categories = (business.categories || []).join(' ').toLowerCase();
            const locations = (business.locations || []).join(' ').toLowerCase();
            const addresses = (business.addresses || []).map(a => `${a.city || ''} ${a.street || ''}`).join(' ').toLowerCase();
            const keywords_field = (business.keywords || []).join(' ').toLowerCase();
            const phoneNumbers = (business.phone_numbers || []).map(p => p?.number || '').join(' ').toLowerCase();
            const websiteUrl = (business.website_url || '').toLowerCase();
            const seoTitle = (business.seo_title || '').toLowerCase();
            const seoDescription = (business.seo_description || '').toLowerCase();
            const pdfNames = (business.pdf_files || []).map(f => `${f?.name || ''} ${f?.original_filename || ''}`).join(' ').toLowerCase();
            const landingText = extractLandingText(business.landing_page_config).toLowerCase();

            const indexContent = idx ? (idx.content || '').toLowerCase() : '';
            const indexKeywords = idx ? (idx.keywords || []).join(' ').toLowerCase() : '';
            const recTexts = (recsByBusiness.get(business.id) || []).join(' ').toLowerCase();

            keywords.forEach(kw => {
                const term = kw.toLowerCase().trim();
                if (!term) return;

                if (name.includes(term)) score += 15;
                if (categories.includes(term)) score += 10;
                if (description.includes(term)) score += 5;
                if (detailedDescription.includes(term)) score += 4;
                if (keywords_field.includes(term)) score += 6;
                if (indexKeywords.includes(term)) score += 5;
                if (indexContent.includes(term)) score += 1;
                if (locations.includes(term)) score += 5;
                if (addresses.includes(term)) score += 4;
                // שדות עסק נוספים — חיפוש עומק
                if (phoneNumbers.includes(term)) score += 6;
                if (websiteUrl.includes(term)) score += 4;
                if (seoTitle.includes(term)) score += 5;
                if (seoDescription.includes(term)) score += 3;
                if (pdfNames.includes(term)) score += 4;
                if (landingText.includes(term)) score += 3;
                if (recTexts.includes(term)) score += 3;
            });

            return { business, score };
        });

        // Two-stage retrieval: broad deterministic recall, then evidence-based AI reranking.
        const candidates = scored.filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score).slice(0, 45);
        let rankedCandidates = candidates;
        if (candidates.length) {
            try {
                const shortlist = candidates.map(({business}, i) => ({
                    id: business.id, name: business.name,
                    description: escapeSearch(business.description).slice(0, 380),
                    details: escapeSearch(business.detailed_description).slice(0, 1250),
                    categories: (business.categories || []).slice(0, 24),
                    subcategory: business.sub_category || '',
                    index: escapeSearch(indexMap.get(business.id)?.content).slice(0, 550),
                }));
                const judgement = await base44.asServiceRole.integrations.Core.InvokeLLM({
                    prompt: `Evaluate REAL relevance of each business for the user's ORIGINAL request. Answer in JSON.
User: ${query}
Candidates: ${JSON.stringify(shortlist)}
CRITICAL: Only choose businesses that demonstrably provide the requested service.
A general word such as "ייעוץ", "משפחה", "שירות" or a loosely associated category NEVER proves relevance.
Interpret Hebrew meaning, distinguish primary requested service from an ancillary service, honor explicit negatives and mandatory constraints. For vague requests select the most directly applicable professions.
Use ONLY candidate IDs. If none is a credible match, return an empty array. Do NOT pad results.
Rank high-confidence matches first. Give reason grounded in the candidate's stated service.
Return matches as an array of {id, relevance (0-100), reason}. Include only evidence-backed matches with relevance >= 65.`,
                    response_json_schema: {
                        type: 'object',
                        properties: {
                            matches: { type: 'array', items: {type:'object', properties: {
                                id:{type:'string'}, relevance:{type:'number'}, reason:{type:'string'}
                            }, required:['id','relevance','reason']} }
                        }, required:['matches']
                    }
                });
                const byId = new Map(candidates.map(x => [x.business.id, x]));
                // A model's self-reported score is insufficient; require evidence of a specific service.
                // Exact business/category/description matches are privileged over broad expanded-keyword matches.
                const generic = new Set(['ייעוץ','שירות','מקצועי','עסק','משפחה','עזרה','ליווי','הסכם','טיפול','לקוח','פתרון','איכות','מרכז']);
                const distinctive = keywords.map(v => String(v).trim().toLowerCase())
                    .filter(v => v.length >= 4 && v.length <= 38 && !generic.has(v) && !v.includes(' ' + 'אני' + ' '));
                const hasDirectEvidence = business => {
                    const service = [business.name, business.description, business.detailed_description,
                        ...(business.categories || []), business.sub_category || ''].join(' ').toLowerCase();
                    return distinctive.some(k => service.includes(k) && k !== String(query).toLowerCase());
                };
                const used = new Set();
                rankedCandidates = (judgement?.matches || [])
                    .filter(x => x.relevance >= 70 && byId.has(x.id) && hasDirectEvidence(byId.get(x.id).business) && !used.has(x.id) && used.add(x.id))
                    .sort((a,b) => b.relevance - a.relevance)
                    .map(x => ({...byId.get(x.id), relevance:x.relevance, reason:x.reason}));
            } catch (e) {
                console.warn('AI ranking failed, using lexical fallback', e);
                // Fallback should favor direct domain signals; do not surface unrelated expanded-word matches.
                rankedCandidates = candidates.filter(x => x.score >= 20);
            }
        }
        const topResults = rankedCandidates.slice(0, 20).map(item => ({
            ...toPublicBusiness(item.business),
            match_reason: item.reason || '',
            relevance: item.relevance || null
        }));

        // דפי תוכן נוספים באתר (לא עסקים)
        const contentResults = [];
        const lowerKeywords = keywords.map(k => k.toLowerCase().trim()).filter(k => k);
        const matchAny = (text) => {
            if (!text) return false;
            const t = text.toLowerCase();
            return lowerKeywords.some(k => t.includes(k));
        };

        if (seoPages) {
            seoPages.forEach(p => {
                if (!activeBusinessIds.has(p.business_id)) return;
                if (matchAny(`${p.business_name} ${p.h1_title} ${p.meta_title} ${p.meta_description} ${p.category} ${p.city}`)) {
                    contentResults.push({
                        type: 'דף עסק',
                        title: p.business_name,
                        subtitle: `${p.category} • ${p.city}`,
                        url: `/${p.slug}`
                    });
                }
            });
        }

        if (categoryCityPages) {
            categoryCityPages.forEach(p => {
                if (matchAny(`${p.category} ${p.city} ${p.h1_title} ${p.meta_title} ${p.meta_description} ${p.intro_paragraph} ${p.why_section_text}`)) {
                    contentResults.push({
                        type: 'דף קטגוריה/עיר',
                        title: p.h1_title || `${p.category} ב${p.city}`,
                        subtitle: `${p.category} • ${p.city}`,
                        url: `/c/${p.slug}`
                    });
                }
            });
        }

        // ביטול כפילויות לפי URL והגבלה
        const seenUrls = new Set();
        const dedupedContent = contentResults.filter(c => {
            if (!c.url || seenUrls.has(c.url)) return false;
            seenUrls.add(c.url);
            return true;
        }).slice(0, 12);

        return Response.json({ results: topResults, contentResults: dedupedContent, keywords });
    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}