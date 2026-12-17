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

// An active "temporary image" is a promotion OR a special announcement.
// Never invent specific prices or discounts; their details exist only in media.
const activePromotion = business => {
    const url = typeof business?.temporary_image_url === 'string'
        ? business.temporary_image_url.trim() : '';
    const expiry = business?.temporary_image_expiry_date;
    const expiryMs = expiry ? new Date(expiry).getTime() : NaN;
    if (!/^https:\/\//i.test(url) || !Number.isFinite(expiryMs) ||
        expiryMs <= Date.now() || business?.temporary_image_hidden === true) {
        return null;
    }
    return { url, expires_at: expiry };
};

// Explicit allowlist: never disclose administrative, owner, verification, payment or security fields.
const toPublicBusiness = b => {
    const promo = activePromotion(b);
    return {
        id: b.id, name: b.name, description: b.description,
        categories: b.categories || [], main_category: b.main_category,
        sub_category: b.sub_category, locations: b.locations || [],
        image_urls: b.image_urls || [], phone_numbers: b.phone_numbers || [],
        website_url: b.website_url || '',
        business_video_url: b.business_video_url || null,
        addresses: (b.addresses || []).map(a => ({ city: a.city || '' })),
        payment_plan: b.payment_plan === 'premium' ? 'premium' : null,
        temporary_image_url: promo?.url || null,
        temporary_image_expiry_date: promo?.expires_at || null,
        active_promotion: promo
    };
};
const escapeSearch = v => String(v || '').toLowerCase().replace(/<[^>]*>/g, ' ').trim();
// Normalize common Hebrew service variations instead of relying on identical spelling.
// פרות/פירות and עיצוב/עיצובי are frequent real business-category variations.
const normalizeServiceText = text => String(text || '').toLowerCase()
    .replace(/פֵּ?/g, 'פ').replace(/פרות/g, 'פירות')
    .replace(/עיצובי(?=\s)/g, 'עיצוב')
    .replace(/\s+/g, ' ').trim();
const containsService = (haystack, term) => {
    const h = normalizeServiceText(haystack);
    const n = normalizeServiceText(term);
    return n.length > 2 && h.includes(n);
};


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

// V6: the AI also picks from the categories that businesses actually use, so matching
// no longer depends only on the wording it invents on each run.
export default async function(req) {
    try {
        const base44 = createClientFromRequest(req);
        const payload = await req.json();
        const query = typeof payload?.query === 'string' ? payload.query.trim().slice(0, 350) : '';

        if (!query) {
            return Response.json({ search_version: 2, results: [], contentResults: [], keywords: [] });
        }

        const businessesPromise = base44.asServiceRole.entities.Business.filter({ is_active: true }, undefined, 1000);
        // Only specific categories are offered to the AI: a category shared by many businesses
        // (such as "events") describes a theme, not a service, and would flood the results.
        const categoriesPromise = businessesPromise.then(list => {
            const counts = new Map();
            for (const b of (list || []).filter(isBusinessActiveSubscription)) {
                for (const c of new Set([...(b.categories || []), b.main_category, b.sub_category].filter(Boolean).map(x => String(x).trim()))) {
                    counts.set(c, (counts.get(c) || 0) + 1);
                }
            }
            return [...counts].filter(([, n]) => n <= 30).map(([c]) => c).sort();
        });

        const [allActiveBusinesses, indices, recommendations, seoPages, categoryCityPages, llmRes] = await Promise.all([
            businessesPromise,
            base44.asServiceRole.entities.BusinessSearchIndex.filter({}, undefined, 1000),
            base44.asServiceRole.entities.Recommendation.filter({ admin_approved: true }, undefined, 1000),
            base44.asServiceRole.entities.BusinessSeoPage.filter({ is_active: true }, undefined, 1000),
            base44.asServiceRole.entities.CategoryCityPage.filter({}, undefined, 1000),
            categoriesPromise.then(siteCategories => base44.asServiceRole.integrations.Core.InvokeLLM({
                prompt: `
                    You analyze a Hebrew business-directory query, not a general web search.
                    User Query: "${query}"
                    Identify the ACTUAL service needed, even if the user describes a problem without naming a profession.
                    Respond only in JSON with:
                    primary_services: 2-8 short, DISTINCTIVE Hebrew service/profession names that directly solve the need.
                    keywords: up to 12 specific synonyms for retrieving POSSIBLE candidates, never generic terms
                      such as ייעוץ, שירות, משפחה, מקצועי, ליווי, פתרון, מחיר, בית, עסק.
                    Important: A generic context word does NOT prove a service match. Avoid unrelated professions.
                    Don't expand geographic names to nearby cities; location restrictions are evaluated separately.
                    Example "אני צריך עזרה בתהליך פירוד" => primary_services:
                    ["גישור בגירושין","מגשר גירושין","דיני משפחה","טוען רבני","ייעוץ גירושין"].
                    For "עיצוב פירות לאירוע" include "עיצובי פירות", "מגשי פירות",
                    "מגשי פרות" and fruit carving. Avoid generic event planners without fruit service.
                    Example "אני רוצה להוציא ספר קודש" => primary_services:
                    ["הוצאה לאור","עריכת ספרים","עימוד ספרים","עיצוב ספרים","דפוס ספרים"].
                    Extract required_location: an exact city or region only when user specified it (e.g. "רק בירושלים" -> "ירושלים"). Do not invent.
                    Return required_location as empty string if unspecified.
                    Return excluded_services as a short array of service types explicitly rejected by user ("לא הדפסה" -> ["דפוס","הדפסה"]).
                    Also return matched_categories: 0-6 entries copied EXACTLY from SITE CATEGORIES below, naming the
                    professions or products that directly fulfil the need, including the profession that usually
                    does the job (e.g. invitations => the graphic design categories). Pick only the 1-4 most specific ones. Never pick broad themes
                    (such as אירועים) or business traits (such as אמינות, שירות אישי).
                    SITE CATEGORIES: ${JSON.stringify(siteCategories)}
                    Return {"primary_services":["..."], "keywords":["..."], "matched_categories":["..."], "required_location":"", "excluded_services":[]}.
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } },
                        primary_services: { type: "array", items: { type: "string" } },
                        expanded_query: { type: "string" },
                        required_location: { type: "string" },
                        excluded_services: { type: "array", items: { type: "string" } },
                        matched_categories: { type: "array", items: { type: "string" } }
                    },
                    required: ["primary_services", "keywords", "matched_categories", "required_location", "excluded_services"]
                }
            }).catch(err => {
                console.warn("LLM failed, using fallback:", err);
                return { keywords: query.split(/\s+/) };
            }))
        ]);

        const broadStopwords = new Set(['שירות', 'ייעוץ', 'מקצועי', 'משפחה', 'עזרה', 'עסק', 'עסקים', 'פתרון',
            'ליווי', 'מומלץ', 'בית', 'ישראל', 'מחיר', 'טיפול', 'לקוח', 'לקוחות', 'איכות', 'נכון']);
        const cleanTerms = (values, cap) => [...new Set((Array.isArray(values) ? values : [])
            .filter(v => typeof v === 'string')
            .map(v => v.trim().toLowerCase())
            .filter(v => v.length >= 3 && v.length <= 45 && !broadStopwords.has(v)))].slice(0, cap);
        const primaryServices = cleanTerms(llmRes?.primary_services, 8);
        // Domain synonym expansion: do not lose businesses with plural/spelling variations.
        if (/פירות|פרות/.test(query) && /עיצוב|מגש|אירוע|סידור/.test(query)) {
            for (const synonym of ['עיצוב פירות', 'עיצובי פירות', 'מגשי פירות', 'מגשי פרות']) {
                if (!primaryServices.includes(synonym)) primaryServices.push(synonym);
            }
        }
        if (/פירוד|גירושין|גירושין|להיפרד|מתגרש/.test(query)) {
            for (const synonym of ['גישור בגירושין', 'מגשר גירושין', 'מגשר בגירושין',
                                   'טוען רבני', 'תביעת גירושין']) {
                if (!primaryServices.includes(synonym)) primaryServices.push(synonym);
            }
        }
        const excludedServices = cleanTerms(llmRes?.excluded_services, 10);
        const requiredLocation = typeof llmRes?.required_location === 'string'
            ? llmRes.required_location.trim().toLowerCase().slice(0, 70) : '';
        const excludedArea = (business, area) => {
            const locations = [
                ...(business.locations || []),
                ...(business.addresses || []).map(a => a?.city)
            ].filter(Boolean).map(x => String(x).trim().toLowerCase());
            if (!area || area === 'ארצי' || area === 'כל הארץ') return false;
            if (locations.some(x => ['ארצי','כל הארץ'].includes(x) || x === area || x.includes(area))) return false;
            // Explicit region claims, not guessed proximity.
            const aliases = area === 'בני ברק' ? ['גוש דן','מרכז']
                : area === 'רמת גן' || area === 'גבעתיים' || area === 'תל אביב' ? ['גוש דן','מרכז'] : [];
            return !locations.some(x => aliases.includes(x));
        };
        const keywords = cleanTerms([...primaryServices, ...(llmRes?.keywords || [])], 20);
        // Include the user wording for literal business names and exact-service searches.
        const originalTerms = cleanTerms([query, ...query.split(/\s+/)], 24);
        const allRetrievalTerms = [...new Set([...keywords, ...originalTerms])];
        console.log("Search term count:", allRetrievalTerms.length);

        const activeBusinesses = (allActiveBusinesses || [])
            .filter(isBusinessActiveSubscription)
            .filter(b => !excludedArea(b, requiredLocation));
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

        const matchedCategories = new Set((Array.isArray(llmRes?.matched_categories) ? llmRes.matched_categories : [])
            .slice(0, 6).map(c => normalizeServiceText(c)).filter(Boolean));
        const inMatchedCategory = b => [...(b.categories || []), b.main_category, b.sub_category]
            .some(c => c && matchedCategories.has(normalizeServiceText(c)));

        // Separate high-trust evidence (business name, category, explicitly described service)
        // from weak mentions (PDF filenames, SEO, recommendations, index expansions).
        const scored = activeBusinesses.map(business => {
            const idx = indexMap.get(business.id);
            const core = [business.name, business.main_category, business.sub_category,
                ...(business.categories || [])].join(' ').toLowerCase();
            const descriptive = [business.description, business.detailed_description,
                extractLandingText(business.landing_page_config)].join(' ').replace(/<[^>]*>/g, ' ').toLowerCase();
            const weakText = [idx?.content, ...(idx?.keywords || []), ...(business.keywords || []),
                business.seo_title, business.seo_description,
                ...(recsByBusiness.get(business.id) || [])].join(' ').toLowerCase();
            const directServices = primaryServices.filter(term => containsService(core, term));
            const describedServices = primaryServices.filter(term => containsService(descriptive, term));
            let strong = 0;
            for (const term of primaryServices) {
                if (containsService(core, term)) strong += 85;
                else if (containsService(descriptive, term)) strong += 38;
            }
            for (const term of allRetrievalTerms) {
                if (containsService(core, term)) strong += 13;
                else if (containsService(descriptive, term)) strong += 5;
            }
            const categoryMatch = inMatchedCategory(business);
            if (categoryMatch) strong += 60;
            const categoryOnly = categoryMatch && directServices.length === 0 && describedServices.length === 0;
            let weak = 0;
            for (const term of allRetrievalTerms) {
                if (containsService(weakText, term)) weak += 1;
            }
            const negativeCore = excludedServices.some(term => core.includes(term));
            const positiveCore = directServices.length > 0 || describedServices.length > 0;
            const disallowed = negativeCore && !positiveCore;
            return { business, score: disallowed ? 0 : strong + Math.min(weak, 12),
                strong, directServices, describedServices, categoryMatch, categoryOnly };
        });
        // Stage 1: fast lexical retrieval over the entire eligible catalogue.
        const ordered = scored.filter(x => x.score > 0).sort((a, b) => b.score - a.score);
        const candidates = [...ordered.filter(x => x.strong >= 20).slice(0, 30)];
        if (candidates.length < 20) {
            const seen = new Set(candidates.map(x => x.business.id));
            candidates.push(...ordered.filter(x => !seen.has(x.business.id)).slice(0, 20 - candidates.length));
        }

        // Stage 2: semantic CATALOG RECALL. The first stage cannot see a clinic or office
        // when the user merely describes the *purpose* ("somewhere to meet for a fee").
        // Ask the built-in model to inspect compact PUBLIC descriptions of all eligible
        // businesses, WITHOUT requiring any matching query word or preselected profession.
        // Use only when deterministic evidence is sparse to contain latency/credit cost.
        const directEvidenceCount = scored.filter(x => x.directServices.length ||
            x.describedServices.length || x.categoryMatch).length;
        const shouldDiscover = directEvidenceCount < 4;
        if (shouldDiscover && activeBusinesses.length) {
            const batchSize = 75;
            const batches = [];
            for (let offset = 0; offset < Math.min(activeBusinesses.length, 1000); offset += batchSize) {
                batches.push(activeBusinesses.slice(offset, offset + batchSize));
            }
            const discoveries = await Promise.all(batches.map(async batch => {
                try {
                    const catalogue = batch.map(business => ({
                        id: business.id,
                        name: String(business.name || '').slice(0, 95),
                        categories: (business.categories || []).slice(0, 10),
                        description: escapeSearch(business.description).slice(0, 230),
                        details: escapeSearch(business.detailed_description).slice(0, 160)
                    }));
                    const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
                        prompt: `You are selecting business-directory results using SEMANTIC MEANING, not word overlap.
User's ORIGINAL request: ${query}
Candidate businesses (a catalogue batch, not ranked):
${JSON.stringify(catalogue)}
Think of the job the user needs done and the REAL-WORLD SOLUTIONS that satisfy it.
A request describing an activity may imply a rental, physical facility, service or professional
whose name has no words in common with the original request.
Consider every business in this batch; do not restrict yourself to keyword matches.
Only choose businesses whose actual description, name or categories CLEARLY OFFER what is
functionally required. Do NOT assume that every rentable facility is suitable for every activity:
a photo studio for shooting is not proven to be a private meeting space; a therapist
is not automatically a qualified divorce mediator. Match the *specific service and intended use*,
not merely adjacent industries.
Reject businesses that could conceivably adapt their offering but don't advertise a
suitable service or facility. State the explicit offering that makes the fit direct.
Honor ALL hard exclusions, location requirements and service constraints.
Required location: ${requiredLocation || 'not specified'}.
Excluded services: ${JSON.stringify(excludedServices)}.
Do not invent names or business IDs. Return 0-10 matches; empty if none.
Return JSON: {"matches":[{"id":"catalog-id","confidence":0-100,"reason":"short factual service evidence"}]}.`,
                        response_json_schema: {
                            type: 'object',
                            properties: { matches: { type: 'array', items: { type: 'object',
                                properties: { id: {type:'string'}, confidence:{type:'number'},
                                    reason:{type:'string'} },
                                required:['id','confidence','reason'] } } },
                            required:['matches']
                        }
                    });
                    const allowed = new Set(batch.map(x => x.id));
                    return (response?.matches || []).filter(x => allowed.has(x.id) &&
                        Number.isFinite(x.confidence) && x.confidence >= 70);
                } catch (error) {
                    console.warn('Catalog semantic recall failed for batch', error);
                    return [];
                }
            }));
            const selected = new Set(candidates.map(x => x.business.id));
            const byId = new Map(scored.map(x => [x.business.id, x]));
            const discovered = discoveries.flat().sort((a,b) => b.confidence - a.confidence);
            for (const item of discovered) {
                if (selected.has(item.id)) {
                    const candidate = candidates.find(x => x.business.id === item.id);
                    if (candidate) candidate.semanticEvidence = true;
                    continue;
                }
                const match = byId.get(item.id);
                if (!match) continue;
                // The catalogue LLM's independent match is *candidate discovery*, not
                // permission to display a business: the final LLM still reranks/rejects.
                candidates.push({...match, semanticEvidence: true, discoveryReason: item.reason});
                selected.add(item.id);
                if (candidates.length >= 45) break;
            }
        }
        let rankedCandidates = candidates;
        if (candidates.length) {
            try {
                const shortlist = candidates.map(({business}, i) => ({
                    id: business.id, name: business.name,
                    description: escapeSearch(business.description).slice(0, 380),
                    details: escapeSearch(business.detailed_description).slice(0, 850),
                    categories: (business.categories || []).slice(0, 24),
                    subcategory: business.sub_category || '',
                    index: escapeSearch(indexMap.get(business.id)?.content).slice(0, 250),
                    category_match: !!candidates.find(x => x.business.id === business.id)?.categoryMatch,
                    semantic_discovery: !!candidates.find(x => x.business.id === business.id && x.semanticEvidence),
                }));
                const judgement = await base44.asServiceRole.integrations.Core.InvokeLLM({
                    prompt: `Evaluate REAL relevance of each business for the user's ORIGINAL request. Answer in JSON.
User: ${query}
Candidates: ${JSON.stringify(shortlist)}
CRITICAL: Only choose businesses that demonstrably solve the underlying need.
Be conservative about FUNCTIONAL SUITABILITY. The provider must explicitly offer
a service or facility that supports the user's requested activity, not just a loosely
related profession or room. Do not equate any rental with a suitable meeting room,
or general relationship counseling with specialized separation mediation.
Reject optional adjacent providers rather than expanding the answers artificially.
The user's words may describe a goal rather than a named profession, facility or service.
A venue or rentable room can meet a request for somewhere to conduct a meeting even if
the listing never says "meeting"; judge the ACTUAL offer, not exact phrase overlap.
Semantically discovered businesses must be independently verified with catalog evidence.
A general word such as "ייעוץ", "משפחה", "שירות" or a loosely associated category NEVER proves relevance.
Interpret Hebrew meaning, distinguish primary requested service from an ancillary service.
Candidates with category_match=true are listed under a category that fits the request. Include them
when the category is the same trade as the request, even if the description is short or generic (for example a renovation
contractor listed under renovations). Reject them only when the listing is clearly about something else (a different product
or an adjacent trade, such as page layout when the request is invitations for an event).
Required location: ${requiredLocation || 'not specified'}.
Excluded service types: ${JSON.stringify(excludedServices)}.
Never recommend an excluded service. Honor explicit negatives and mandatory constraints. For vague requests select the most directly applicable professions.
Use ONLY candidate IDs. If none is a credible match, return an empty array. Do NOT pad results. But INCLUDE ALL explicitly relevant vendors, not merely the top three.
Reject businesses whose apparent match is only a broad ancillary topic (e.g. generic זוגי,
טיפול, ייעוץ, פוליגרף when user needs a divorce mediator) rather than the specific professional service.
Do not select candidates because their descriptions repeat words. Rank high-confidence matches first.
Give reason grounded in the candidate's stated service.
Return matches as an array of {id, relevance (0-100), direct_fit (boolean), reason}.
direct_fit is true ONLY when this candidate's advertised service directly satisfies the
required purpose without speculative extra capabilities.
Include only evidence-backed matches with relevance >= 70; do not include adjacent
providers solely to fill the list.`,
                    response_json_schema: {
                        type: 'object',
                        properties: {
                            matches: { type: 'array', items: {type:'object', properties: {
                                id:{type:'string'}, relevance:{type:'number'}, direct_fit:{type:'boolean'},
                                reason:{type:'string'}
                            }, required:['id','relevance','direct_fit','reason']} }
                        }, required:['matches']
                    }
                });
                const byId = new Map(candidates.map(x => [x.business.id, x]));
                // A model's self-reported score is insufficient; require evidence of a specific service.
                // Exact business/category/description matches are privileged over broad expanded-keyword matches.
                const hasDirectEvidence = item =>
                    item.directServices.length > 0 || item.describedServices.length > 0 ||
                    item.semanticEvidence === true || item.categoryMatch ||
                    (primaryServices.length === 0 && item.strong >= 25);
                const used = new Set();
                rankedCandidates = (judgement?.matches || [])
                    .filter(x => Number.isFinite(x.relevance) && x.direct_fit === true &&
                        x.relevance >= (byId.get(x.id)?.semanticEvidence ? 82 : 70) &&
                        byId.has(x.id) && hasDirectEvidence(byId.get(x.id)) &&
                        !used.has(x.id) && used.add(x.id))
                    .sort((a,b) => b.relevance - a.relevance)
                    .map(x => ({...byId.get(x.id), relevance:x.relevance, reason:x.reason}));
            } catch (e) {
                console.warn('AI ranking failed, using lexical fallback', e);
                // Fallback should favor direct domain signals; do not surface unrelated expanded-word matches.
                // If the second verification model is unavailable, do not display
                // independently recalled candidates without the final relevance gate.
                rankedCandidates = candidates.filter(x => x.directServices.length > 0 ||
                    x.describedServices.length > 0 || x.categoryMatch).slice(0, 8);
            }
        }
        // An exact published business-name request is a direct navigation intent.
        // Do not let LLM profession inference accidentally suppress a named business.
        // This rule is generic for ALL business names, not a domain-specific synonym.
        const normalizedQuery = normalizeServiceText(query)
            .replace(/[\u0591-\u05c7]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ')
            .replace(/\s+/g, ' ').trim();
        const namedBusinesses = activeBusinesses.filter(b => {
            const name = normalizeServiceText(b.name)
                .replace(/[\u0591-\u05c7]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ')
                .replace(/\s+/g, ' ').trim();
            if (name.length < 8 || name.split(' ').length < 2) return false;
            const position = normalizedQuery.indexOf(name);
            if (position < 0) return false;
            const prefix = normalizedQuery.slice(Math.max(0,position - 14),position).trim();
            return !/(?:^|\s)(?:לא|בלי|למעט)$/.test(prefix);
        }).map(b => ({
            business: b,
            relevance: 100,
            reason: 'התאמה מדויקת לשם העסק שביקשת'
        }));
        const namedIds = new Set(namedBusinesses.map(x => x.business.id));
        const prioritized = [...namedBusinesses,
            ...rankedCandidates.filter(x => !namedIds.has(x.business.id))];

        const topResults = prioritized.slice(0, 20).map(item => ({
            ...toPublicBusiness(item.business),
            site_summary: String(indexMap.get(item.business.id)?.site_summary || '').substring(0, 700),
            match_reason: item.reason || '',
            relevance: item.relevance || null
        }));

        // דפי תוכן נוספים באתר (לא עסקים)
        const contentResults = [];
        const lowerKeywords = primaryServices.map(k => k.toLowerCase().trim()).filter(k => k);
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

        return Response.json({ search_version: 6, results: topResults, contentResults: dedupedContent, keywords, matched_categories: [...matchedCategories] });
    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}