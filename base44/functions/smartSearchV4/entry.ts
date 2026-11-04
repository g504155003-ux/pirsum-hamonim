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
    business_video_url: b.business_video_url || null,
    addresses: (b.addresses || []).map(a => ({ city: a.city || '' })),
    payment_plan: b.payment_plan === 'premium' ? 'premium' : null,
    temporary_image_url: b.temporary_image_url || null,
    temporary_image_expiry_date: b.temporary_image_expiry_date || null
});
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

export default async function(req) {
    try {
        const base44 = createClientFromRequest(req);
        const payload = await req.json();
        const query = typeof payload?.query === 'string' ? payload.query.trim().slice(0, 350) : '';

        if (!query) {
            return Response.json({ search_version: 2, results: [], contentResults: [], keywords: [] });
        }

        const [allActiveBusinesses, indices, recommendations, seoPages, categoryCityPages] = await Promise.all([
            base44.asServiceRole.entities.Business.filter({ is_active: true }, undefined, 1000),
            base44.asServiceRole.entities.BusinessSearchIndex.filter({}, undefined, 1000),
            base44.asServiceRole.entities.Recommendation.filter({ admin_approved: true }, undefined, 1000),
            base44.asServiceRole.entities.BusinessSeoPage.filter({ is_active: true }, undefined, 1000),
            base44.asServiceRole.entities.CategoryCityPage.filter({}, undefined, 1000)
        ]);

        // Give the model the REAL inventory of service categories, instead of
        // inventing synonyms that may not occur anywhere in the catalog.
        const realCategories = [...new Set((allActiveBusinesses || [])
            .filter(isBusinessActiveSubscription)
            .flatMap(b => (b.categories || []).filter(x => typeof x === 'string' && x.trim())))];
        const catalogCategoryText = JSON.stringify(realCategories.slice(0, 850));
        const llmRes = base44.asServiceRole.integrations.Core.InvokeLLM({
                prompt: `
                    You analyze a Hebrew business-directory query, not a general web search.
                    User Query: "${query}"
                    ACTUAL AVAILABLE SERVICE CATEGORIES: ${catalogCategoryText}
                    Also return catalog_categories, a list of up to 12 EXACT category labels
                    from ACTUAL AVAILABLE SERVICE CATEGORIES that could directly deliver the needed
                    practical outcome. Interpret the user's need broadly across equivalent
                    facilities/professions/services but avoid categories with only a TOPICAL
                    relationship. Do not choose unrelated specialties (such as photography
                    studio rental when seeking a private consulting meeting room).
                    Treat "גם בעלות" / "גם בתשלום" as willingness to PAY, not real-estate purchase.
                    If seeking a photographer for a celebration, a general photographer
                    and event photographer can be suitable. An event designer or sound engineer is not.
                    Distinguish an action from a topic: when user wants to publish a book,
                    "ספרי קודש" alone is not enough; prioritize editing, typesetting, publishing.
                    Identify the ACTUAL service needed, even if the user describes a problem without naming a profession.
                    Respond only in JSON with:
                    primary_services: 2-8 short, DISTINCTIVE Hebrew service/profession names that directly solve the need.
                    keywords: up to 12 specific synonyms for retrieving POSSIBLE candidates, never generic terms
                      such as ייעוץ, שירות, משפחה, מקצועי, ליווי, פתרון, מחיר, בית, עסק.
                    Important: A generic context word does NOT prove a service match. Avoid unrelated professions.
TRANSFERABLE SERVICE principle: when a service is professionally transferable across
contexts (e.g. photography at one type of family celebration versus another), include
the general service and relevant adjacent EVENT TYPE expertise; do not require the
exact kind of celebration in the listing. Do not confuse related services with the
requested core service (audio production is not photography).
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
                    Return {"primary_services":["..."], "keywords":["..."], "catalog_categories":["..."], "required_location":"", "excluded_services":[]}.
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } },
                        primary_services: { type: "array", items: { type: "string" } },
                        catalog_categories: { type: "array", items: { type: "string" } },
                        expanded_query: { type: "string" },
                        required_location: { type: "string" },
                        excluded_services: { type: "array", items: { type: "string" } }
                    },
                    required: ["primary_services", "keywords", "catalog_categories", "required_location", "excluded_services"]
                }
            }).catch(err => {
                console.warn("LLM failed, using fallback:", err);
                return { keywords: query.split(/\s+/) };
            });
        const chosenCatalogCategories = (Array.isArray(llmRes?.catalog_categories) ?
            llmRes.catalog_categories : []).filter(v => typeof v === 'string' &&
                realCategories.includes(v)).slice(0, 15);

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
        // Ground geographic requirements in actual location labels and the user's text;
        // never exclude every business on a model-invented or inflected city name.
        const realLocations = [...new Set((allActiveBusinesses || []).flatMap(b =>
            [...(b.locations || []), ...(b.addresses || []).map(a => a?.city)]
                .filter(x => typeof x === 'string' && x.trim())))];
        const normalizedOriginal = String(query).toLowerCase();
        const locationsMentioned = realLocations
            .map(x => x.trim().toLowerCase())
            .filter(x => x.length >= 3)
            .filter(x => {
                const at = normalizedOriginal.indexOf(x);
                if (at === -1) return false;
                const before = normalizedOriginal.slice(Math.max(0, at - 6), at);
                return !/לא\s*[בלמ]?\s*$|בלי\s*[בלמ]?\s*$/.test(before);
            })
            .sort((a,b) => b.length - a.length);
        const proposedLocation = typeof llmRes?.required_location === 'string'
            ? llmRes.required_location.trim().toLowerCase().slice(0, 70) : '';
        const normalizedProposed = realLocations.map(x => x.trim().toLowerCase())
            .find(x => proposedLocation === x || proposedLocation.endsWith('ב' + x) ||
                proposedLocation.endsWith('ל' + x)) || '';
        const requiredLocation = locationsMentioned[0] || normalizedProposed;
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
        const literalServiceRequest = normalizeServiceText(query)
            .replace(/^(?:אני\s+)?(?:מחפש(?:ת)?|צריך(?:ה)?|רוצה|דרוש|זקוק(?:ה)?)(?:\s+לי)?\s+/, '')
            .trim();
        console.log("Search term count:", allRetrievalTerms.length);

        const activeBusinesses = (allActiveBusinesses || [])
            .filter(isBusinessActiveSubscription)
            .filter(b => !excludedArea(b, requiredLocation));
        if (query === 'חדר פגישות להשכרה בירושלים') {
            console.info('SEARCH_V4_QA_GEO', JSON.stringify({
                requiredLocation, selectedCategories: chosenCatalogCategories,
                eligibleAfterGeo: activeBusinesses.length,
                rentalNames: activeBusinesses.filter(b => /להשכרה|חלל עבודה/.test([b.name, ...(b.categories||[])].join(' '))).map(b=>b.name)
            }));
        }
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
            // Literal full phrase is direct evidence even when the model fails to
            // infer the category. It must match the actual service listing.
            const exactLiteral = literalServiceRequest.split(/\s+/).length >= 3 &&
                literalServiceRequest.length >= 12 &&
                containsService([business.name, business.description,
                    ...(business.categories || [])].join(' '), literalServiceRequest);
            const catalogCategoryHits = chosenCatalogCategories.filter(term =>
                (business.categories || []).includes(term));
            const directServices = primaryServices.filter(term => containsService(core, term));
            const describedServices = primaryServices.filter(term => containsService(descriptive, term));
            let strong = exactLiteral ? 250 : catalogCategoryHits.length * 65;
            for (const term of primaryServices) {
                if (containsService(core, term)) strong += 85;
                else if (containsService(descriptive, term)) strong += 38;
            }
            for (const term of allRetrievalTerms) {
                if (containsService(core, term)) strong += 13;
                else if (containsService(descriptive, term)) strong += 5;
            }
            let weak = 0;
            for (const term of allRetrievalTerms) {
                if (containsService(weakText, term)) weak += 1;
            }
            const negativeCore = excludedServices.some(term => core.includes(term));
            const positiveCore = directServices.length > 0 || describedServices.length > 0;
            const disallowed = negativeCore && !positiveCore;
            return { business, score: disallowed ? 0 : strong + Math.min(weak, 12),
                strong, exactLiteral, directServices, describedServices, catalogCategoryHits };
        });
        // Prioritize relevant evidence, not keyword stuffing; reserve slots for long-tail text matches.
        const ordered = scored.filter(x => x.score > 0).sort((a, b) => b.score - a.score);
        const candidates = [...ordered.filter(x => x.strong >= 20).slice(0, 32)];
        if (candidates.length < 30) {
            const selected = new Set(candidates.map(x => x.business.id));
            candidates.push(...ordered.filter(x => !selected.has(x.business.id)).slice(0, 30 - candidates.length));
        }
        // Domain-independent semantic recall. A user can describe a need without
        // using any catalog category or product name. Give the model a compact,
        // factual view of the eligible catalog, not only keyword-filtered results.
        // This is a discovery stage, NOT a final recommendation: final reranking
        // still checks evidence and the original question.
        const semanticRecalled = new Map();
        const discoverSemantic = async () => {
            const distinct = activeBusinesses.filter(b => !candidates.some(x => x.business.id === b.id));
            const compact = distinct.map(b => ({
                id: b.id,
                n: String(b.name || '').slice(0, 75),
                c: (b.categories || []).slice(0, 9).map(c => String(c).slice(0, 40)),
                d: escapeSearch(b.description).slice(0, 190),
                e: escapeSearch(b.detailed_description).slice(0, 170),
                s: String(b.sub_category || '').slice(0, 50)
            }));
            // Batching avoids unbounded single prompts and enables recall from
            // the complete eligible catalog when lexical synonyms fail.
            const batches = [];
            for (let i = 0; i < compact.length; i += 75) batches.push(compact.slice(i, i + 75));
            const semanticChunks = await Promise.all(batches.map(async (batch) => {
                try {
                    const found = await base44.asServiceRole.integrations.Core.InvokeLLM({
                        prompt: `You are performing SEMANTIC RECALL for a Hebrew business directory.
You must understand the practical outcome, not just words or the name of a service.
Find ANY businesses from the provided catalog that can actually fulfill the original need.
USER REQUEST: ${query}
APPROVED BUSINESSES (id, name, categories, short description, details): ${JSON.stringify(batch)}
For a request such as an affordable room for a meeting, meeting space / an office / a rentable clinic
may be suitable, even when the business never says "meeting". Payment willingness ("גם בעלות")
does NOT mean buying real estate; it means the user accepts a paid service.
Similarly infer professions, facilities, goods and services from the need for ANY domain,
but do NOT assume a business offers something unsupported by its listing.
Do not select a provider who merely works with a concept when the user seeks a facility or product.
A provider who explicitly does the SAME SERVICE for a related use-case can be relevant.
For instance, a general event photographer or a wedding photographer may be a candidate
for another family event's photography; an event DJ or video-only editor is not.
Distinguish the function/service from context/occasion, for any domain.
CRITICAL general facility-purpose rule: a space advertised ONLY for a specialized activity
(e.g. photography studio for shoots, storage room for storage, a therapy office used by its owner)
does NOT prove suitability for an unrelated activity (e.g. a private business meeting).
Choose only when the listing supports general-purpose space rental or the intended use.
A location being 'available for rent' alone is NOT proof it is useful for the requested purpose.
Only return candidate IDs in THIS batch, with one exact Hebrew evidence phrase (3+ characters)
copied verbatim from the business name, category or descriptions.
Use only strong direct or logically defensible matches. Never pad. Return up to 15.
Output JSON: {"matches":[{"id":"...","relevance":85,"evidence":"..."}]}.`,
                        response_json_schema: {
                            type: 'object',
                            properties: {
                                matches: { type: 'array', items: { type: 'object', properties: {
                                    id: {type: 'string'}, relevance: {type: 'number'}, evidence: {type: 'string'}
                                }, required: ['id','relevance','evidence'] } }
                            },
                            required: ['matches']
                        }
                    });
                    return Array.isArray(found?.matches) ? found.matches : [];
                } catch (e) {
                    console.warn('Semantic recall chunk failed:', String(e));
                    return [];
                }
            }));
            const eligibleById = new Map(activeBusinesses.map(b => [b.id, b]));
            for (const match of semanticChunks.flat()) {
                const b = eligibleById.get(match?.id);
                const proof = String(match?.evidence || '').trim();
                const profile = [b?.name, b?.description, b?.detailed_description,
                    b?.main_category, b?.sub_category, ...(b?.categories || [])].join(' ');
                // Exact supporting phrase + threshold prevents invented matches.
                if (b && Number(match.relevance) >= 75 && proof.length >= 3 &&
                    normalizeServiceText(profile).includes(normalizeServiceText(proof))) {
                    semanticRecalled.set(b.id, { business: b, score: Math.max(75, Number(match.relevance)),
                        strong: 0, directServices: [], describedServices: [],
                        semanticProof: proof, semanticRelevance: Number(match.relevance) });
                }
            }
        };
        const hasDirectCoverage = candidates.filter(x =>
            x.directServices.length > 0 || x.describedServices.length > 0).length;
        if (hasDirectCoverage < 3) await discoverSemantic();
        const mergedCandidates = [...candidates];
        const existingIds = new Set(candidates.map(x => x.business.id));
        for (const item of [...semanticRecalled.values()].sort((a,b) => b.semanticRelevance - a.semanticRelevance)) {
            if (!existingIds.has(item.business.id)) {
                mergedCandidates.push(item);
                existingIds.add(item.business.id);
            }
        }
        let rankedCandidates = mergedCandidates;
        if (mergedCandidates.length) {
            try {
                const shortlist = mergedCandidates.map(({business}, i) => ({
                    id: business.id, name: business.name,
                    description: escapeSearch(business.description).slice(0, 380),
                    details: escapeSearch(business.detailed_description).slice(0, 850),
                    categories: (business.categories || []).slice(0, 24),
                    subcategory: business.sub_category || '',
                    index: escapeSearch(indexMap.get(business.id)?.content).slice(0, 250),
                    semantic_evidence: mergedCandidates[i]?.semanticProof || '',
                    catalog_category_evidence: mergedCandidates[i]?.catalogCategoryHits || [],
                }));
                const judgement = await base44.asServiceRole.integrations.Core.InvokeLLM({
                    prompt: `Evaluate REAL relevance of each business for the user's ORIGINAL request. Answer in JSON.
User: ${query}
Candidates: ${JSON.stringify(shortlist)}
CRITICAL: Only choose businesses that demonstrably provide the requested service.
A general word such as "ייעוץ", "משפחה", "שירות" or a loosely associated category NEVER proves relevance.
Interpret Hebrew meaning, distinguish primary requested service from an ancillary service.
Required location: ${requiredLocation || 'not specified'}.
Excluded service types: ${JSON.stringify(excludedServices)}.
Never recommend an excluded service. Honor explicit negatives and mandatory constraints. For vague requests select the most directly applicable professions.
Use ONLY candidate IDs. If none is a credible match, return an empty array. Do NOT pad results.
A semantically recalled business may provide the practical outcome even without
any exact keyword overlap. Evaluate semantic_evidence and descriptions carefully. But INCLUDE ALL explicitly relevant vendors, not merely the top three.
Reject businesses whose apparent match is only a broad ancillary topic (e.g. generic זוגי,
טיפול, ייעוץ, פוליגרף when user needs a divorce mediator) rather than the specific professional service.
Do not select candidates because their descriptions repeat words. Rank high-confidence matches first.
TRANSFERABLE CAPABILITY RULE: if business provides exactly the requested type of service,
another context or target audience is not automatically disqualifying. A wedding/event photographer
could photograph another family occasion; never replace photography with event audio or decoration.
TASK VERB vs TOPIC: publishing a book requires book production, editing, typesetting or print services,
NOT mere sale of books. Booking a meeting space requires renting a suitable room,
NOT somebody who conducts meetings. Photographing an event needs photography,
NOT merely event audio or event decorations. Apply this distinction in EVERY domain.
Give reason grounded in the candidate's stated service.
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
                const byId = new Map(mergedCandidates.map(x => [x.business.id, x]));
                // A model's self-reported score is insufficient; require evidence of a specific service.
                // Exact business/category/description matches are privileged over broad expanded-keyword matches.
                const hasDirectEvidence = item =>
                    item.directServices.length > 0 || item.describedServices.length > 0 ||
                    (primaryServices.length === 0 && item.strong >= 25) ||
                    item.catalogCategoryHits?.length > 0 ||
                    (item.semanticProof?.length >= 3 && item.semanticRelevance >= 75);
                const used = new Set();
                rankedCandidates = (judgement?.matches || [])
                    .filter(x => Number.isFinite(x.relevance) && x.relevance >= 70 && byId.has(x.id) && hasDirectEvidence(byId.get(x.id)) && !used.has(x.id) && used.add(x.id))
                    .sort((a,b) => b.relevance - a.relevance)
                    .map(x => ({...byId.get(x.id), relevance:x.relevance, reason:x.reason}));
            } catch (e) {
                console.warn('AI ranking failed, using lexical fallback', e);
                // Fallback should favor direct domain signals; do not surface unrelated expanded-word matches.
                rankedCandidates = mergedCandidates.filter(x =>
                    x.directServices.length > 0 || x.describedServices.length > 0 ||
                    x.catalogCategoryHits?.length > 0 ||
                    (x.semanticProof && x.semanticRelevance >= 80)).slice(0, 12);
            }
        }
        // An exact user phrase in the offered service should never be lost because
        // the language model selected a different catalog synonym.
        const exactSelected = new Set(rankedCandidates.map(x => x.business.id));
        for (const item of candidates.filter(x => x.exactLiteral && x.score > 0)) {
            if (!exactSelected.has(item.business.id) && rankedCandidates.length < 20) {
                rankedCandidates.push({...item, relevance: 95,
                    reason: 'העסק מציין במפורש את השירות שתואר בבקשת החיפוש'});
                exactSelected.add(item.business.id);
            }
        }
        // Recall protection for all domains: a direct multiword catalog service match
        // is high-confidence evidence even if the LLM omitted it in its selected IDs.
        // This does not apply to single generic terms such as "עיצוב" or "ייעוץ".
        const rankedIdsBeforeRecall = new Set(rankedCandidates.map(x => x.business.id));
        const userMeaningfulWords = new Set(normalizeServiceText(query).split(/\s+/)
            .filter(w => w.length >= 4 && !/^(?:מחפש|מחפשת|צריך|צריכה|רוצה|עבור|בשביל|שירות|מישהו|משהו|לתת|שיכול|אפשר|ללא|כולל|האלה)$/.test(w)));
        const strongCategoryEvidence = candidates.filter(item =>
            item.directServices.some(term => {
                if (term.trim().split(/\s+/).length < 2 || term.length < 7) return false;
                // The term must reflect the user's *expressed service*, not just a
                // broad catalog subject invented by the intent-expansion model.
                const overlap = normalizeServiceText(term).split(/\s+/)
                    .filter(w => w.length >= 4 && userMeaningfulWords.has(w)).length;
                if (overlap < 2) return false;
                const names = [item.business.name, item.business.main_category,
                    item.business.sub_category, ...(item.business.categories || [])];
                return names.some(x => containsService(x, term));
            })
        );
        for (const item of strongCategoryEvidence) {
            if (!rankedIdsBeforeRecall.has(item.business.id) && rankedCandidates.length < 20) {
                rankedCandidates.push({ ...item, relevance: 88,
                    reason: 'השירות המבוקש מופיע במפורש בשם העסק או בקטגוריית השירות שלו' });
                rankedIdsBeforeRecall.add(item.business.id);
            }
        }
        // Independent precision gate for semantic-only discoveries.
        // Broad topical relations (e.g. event sound rental vs event photography)
        // are not sufficient to offer the requested service.
        if (rankedCandidates.length < 2) {
            if (semanticRecalled.size === 0) await discoverSemantic();
            const rankedIds = new Set(rankedCandidates.map(x => x.business.id));
            const proposals = [...semanticRecalled.values()]
                .filter(x => x.semanticRelevance >= 82 && !rankedIds.has(x.business.id))
                .sort((a,b) => b.semanticRelevance - a.semanticRelevance)
                .slice(0, 18);
            if (proposals.length) {
                try {
                    const verified = await base44.asServiceRole.integrations.Core.InvokeLLM({
                        prompt: `Act as an independent, STRICT quality auditor of business search results.
ORIGINAL REQUEST: ${query}
RECALLED CANDIDATES: ${JSON.stringify(proposals.map(x => ({
    id:x.business.id, name:x.business.name,
    categories:(x.business.categories||[]).slice(0,15),
    description:escapeSearch(x.business.description).slice(0,380),
    detail:escapeSearch(x.business.detailed_description).slice(0,560),
    evidence:x.semanticProof
})))}
For EVERY candidate, decide whether its actual advertised offering fulfills the core job.
Distinguish the primary thing sought from other services commonly found at the same event.
Examples of exclusions:
- User needs a photographer: a sound-system rental, designer, event producer, photo-backdrop
  provider or video editor is NOT a photographer unless they explicitly offer photography.
- User needs space for a private meeting: a photo studio with photography-only rental is
  NOT proven to offer a general meeting room; an office, meeting room or clinic rented
  by the hour for consultations can be suitable.
- User needs advice: renting a room is not the requested advice.
Service should be practically usable for the request, including constraints.
Don't over-restrict service context: a general event photographer can shoot a bar mitzvah
even if the listing only describes wedding photos or family events. A sound engineer, photo
studio rented to photographers, or event decorator is not a photographer. Apply the same
transferability-versus-adjacency distinction to all categories.
Never pad.
Return only accepted candidate IDs, with an evidence-grounded short justification.
Output JSON {"approved":[{"id":"...","reason":"..."}]}.`,
                        response_json_schema:{
                            type:'object',
                            properties:{approved:{type:'array',items:{type:'object',
                                properties:{id:{type:'string'},reason:{type:'string'}},
                                required:['id','reason']}}},
                            required:['approved']
                        }
                    });
                    const byId = new Map(proposals.map(x=>[x.business.id,x]));
                    for (const chosen of (verified?.approved || [])) {
                        const x = byId.get(chosen.id);
                        if (x && !rankedIds.has(x.business.id) && rankedCandidates.length < 16) {
                            rankedCandidates.push({...x,reason:chosen.reason});
                            rankedIds.add(x.business.id);
                        }
                    }
                } catch(e) { console.warn('Recall verification unavailable',String(e)); }
            }
        }
        if (query === 'חדר פגישות להשכרה בירושלים') {
            console.info('SEARCH_V4_QA_RESULTS', JSON.stringify({
                primaryServices, candidateNames:candidates.map(x=>x.business.name),
                semanticNames:[...semanticRecalled.values()].map(x=>x.business.name),
                finalNames:rankedCandidates.map(x=>x.business.name)
            }));
        }
        const topResults = rankedCandidates.slice(0, 20).map(item => ({
            ...toPublicBusiness(item.business),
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

        return Response.json({ search_version: 2, results: topResults, contentResults: dedupedContent, keywords,
            qa_diagnostics: query === 'חדר פגישות להשכרה בירושלים' ? {
                requiredLocation, chosenCatalogCategories, primaryServices,
                eligibleAfterGeo: activeBusinesses.length,
                relevantEligible: activeBusinesses.filter(b => /להשכרה|חלל עבודה/.test([b.name,...(b.categories||[])].join(' '))).map(b=>b.name),
                candidateNames:candidates.map(x=>x.business.name),
                semanticNames:[...semanticRecalled.values()].map(x=>x.business.name),
                finalNames:rankedCandidates.map(x=>x.business.name)
            } : undefined });
    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}