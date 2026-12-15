import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';
import { makeBusinessSlug, makeLandingPageSlug } from '../../shared/landingPageSlugs.ts';

// ─────────────────────────────────────────────────────────────────────
// Sitemap — מכיל רק דפים שיש בהם תוכן אמיתי:
//  • דפי קטגוריה×עיר (/c/...) — רק כשיש לפחות עסק פעיל אחד שמוגדר במפורש בעיר/שכונה
//  • דפי עסק (/b/...) — כל העסקים הפעילים (עם עימוד, ללא מגבלת 5000)
//  • דפי נחיתה, ודפים סטטיים
// לא נכללים (כדי לא להציף את גוגל בדפים כמעט זהים):
//  • /JoinUs/קטגוריה/עיר
//  • /עסק/קטגוריה/עיר (BusinessSeoPage) — ה-canonical שלהם מצביע על /b/
// ─────────────────────────────────────────────────────────────────────

const MAIN_CITIES = ['ירושלים','בני ברק','בית שמש','מודיעין עילית','ביתר עילית','אלעד','רכסים','עמנואל','קריית יערים','תפרח','אשדוד','פתח תקווה','נתניה','חיפה','צפת','טבריה','נתיבות','אופקים','אשקלון','קריית גת','רחובות','רמלה','לוד','בית שאן','ערד','יבנאל','חריש','גבעת זאב','קריית מלאכי','קריית שמונה','חדרה','רעננה','כפר סבא','הרצליה','תל אביב - יפו','בת ים','חולון','ראשון לציון','רמת גן','גבעתיים','פרדס חנה','זכרון יעקב','טירת כרמל','נהריה','עפולה','נצרת עילית','דימונה','שדרות','אילת','גני מודיעין','כוכב יעקב','כפר חב"ד','יד בנימין','מירון','עמוקה','יסוד המעלה'];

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

const NEIGHBORHOOD_TO_CITY = {};
for (const [city, hoods] of Object.entries(CITY_NEIGHBORHOODS)) {
    for (const h of hoods) NEIGHBORHOOD_TO_CITY[h] = city;
}

const BASE_URL = 'https://pirsum-hamonim.com';
const FUNC_BASE = 'https://pirsum-hamonim.com/api/functions/sitemap';

// אותו פורמט slug כמו ב-CategoryCity.jsx
function makeSlug(category, city) {
    return `${category}-${city}`.replace(/\s+/g, '-').replace(/[^֐-׿a-zA-Z0-9\-]/g, '');
}

// טעינת כל העסקים הפעילים בעימוד (ללא תקרה של 5000)
async function fetchAllActiveBusinesses(base44) {
    const PAGE = 1000;
    const seen = new Set();
    const all = [];
    let skip = 0;
    for (let i = 0; i < 200; i++) {
        const batch = await base44.asServiceRole.entities.Business.filter({ is_active: true }, '-updated_date', PAGE, skip);
        if (!Array.isArray(batch) || batch.length === 0) break;
        let added = 0;
        for (const b of batch) {
            if (b && b.id && !seen.has(b.id)) {
                seen.add(b.id);
                all.push(b);
                added++;
            }
        }
        if (added === 0) break; // skip לא נתמך / אין חדשים — מונע לולאה אינסופית
        skip += batch.length;
        if (batch.length < PAGE) break;
    }
    return all;
}

// המיקומים שהעסק מוגדר בהם במפורש (ללא "ארצי"); שכונה מוסיפה גם את עיר האם שלה
function explicitLocations(b) {
    const raw = new Set();
    (b.locations || []).forEach(l => { if (typeof l === 'string' && l.trim()) raw.add(l.trim()); });
    (b.addresses || []).forEach(a => { if (a && typeof a.city === 'string' && a.city.trim()) raw.add(a.city.trim()); });
    raw.delete('ארצי');
    const out = new Set(raw);
    raw.forEach(loc => {
        const parent = NEIGHBORHOOD_TO_CITY[loc];
        if (parent) out.add(parent);
    });
    return out;
}

async function loadKnownLocations(base44) {
    const known = new Set([...MAIN_CITIES, ...Object.values(CITY_NEIGHBORHOODS).flat()]);
    const menu = await base44.asServiceRole.entities.MenuConfig.filter({ is_active: true }).catch(() => []);
    (Array.isArray(menu) ? menu : []).forEach(i => {
        if ((i.type === 'city' || i.type === 'neighborhood') && i.name) known.add(i.name);
    });
    return known;
}

// כל זוגות קטגוריה×מיקום שיש להם לפחות עסק פעיל אחד
async function buildTaxonomyPairs(base44, businesses) {
    const known = await loadKnownLocations(base44);
    const pairs = new Set();
    for (const b of businesses) {
        const cats = new Set((b.categories || []).filter(c => typeof c === 'string' && c.trim()).map(c => c.trim()));
        if (typeof b.main_category === 'string' && b.main_category.trim()) cats.add(b.main_category.trim());
        if (cats.size === 0) continue;
        for (const loc of explicitLocations(b)) {
            if (!known.has(loc)) continue;
            for (const cat of cats) pairs.add(`${cat}\u0000${loc}`);
        }
    }
    return [...pairs].sort().map(k => { const [category, city] = k.split('\u0000'); return { category, city }; });
}

// תאריך העדכון האמיתי של כל דף /c/: תוכן הדף (CategoryCityPage) או עסק חדש שנוסף אליו — המאוחר מביניהם.
// לא משתמשים ב-updated_date (לא של העסק ולא של הדף): כל צפייה בעסק משנה אותו ומפעילה אוטומציה שמעדכנת גם את הדף.
async function buildTaxonomyLastmods(base44, slugs, businesses) {
    const latest = new Map();
    const bump = (slug, date) => {
        const t = Date.parse(date);
        if (!Number.isNaN(t) && t > (latest.get(slug) || 0)) latest.set(slug, t);
    };

    const wanted = new Set(slugs);
    for (const b of businesses) {
        const cats = new Set([...(b.categories || []), b.main_category].filter(c => typeof c === 'string' && c.trim()).map(c => c.trim()));
        for (const loc of explicitLocations(b)) {
            for (const cat of cats) {
                const slug = makeSlug(cat, loc);
                if (wanted.has(slug)) bump(slug, b.created_date);
            }
        }
    }

    // הדף מציג את הרשומה הראשונה לפי ה-slug (ברירת המחדל: החדשה ביותר), ולכן לוקחים את אותה רשומה
    const CHUNK = 100;
    for (let i = 0; i < slugs.length; i += CHUNK) {
        const records = await base44.asServiceRole.entities.CategoryCityPage.filter(
            { slug: { $in: slugs.slice(i, i + CHUNK) } }, '-created_date', 5000
        );
        const seen = new Set();
        for (const r of records || []) {
            if (seen.has(r.slug)) continue;
            seen.add(r.slug);
            bump(r.slug, r.created_date);
        }
    }
    return latest;
}

export default async function(req) {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);
        const url = new URL(req.url);
        const type = url.searchParams.get('type');
        const page = parseInt(url.searchParams.get('page') || '0');
        const now = new Date().toISOString();

        // ── SITEMAP INDEX ─────────────────────────────────────────────
        if (!type) {
            let xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${FUNC_BASE}?type=static</loc><lastmod>${now}</lastmod></sitemap>
  <sitemap><loc>${FUNC_BASE}?type=businesses</loc><lastmod>${now}</lastmod></sitemap>
  <sitemap><loc>${FUNC_BASE}?type=taxonomy</loc><lastmod>${now}</lastmod></sitemap>`;

            // דפי נחיתה (LandingPage)
            const landingSample = await base44.asServiceRole.entities.LandingPage.list('-created_date', 1).catch(() => []);
            if (Array.isArray(landingSample) && landingSample.length > 0) {
                const LANDING_PAGE_SIZE = 500;
                const rawLanding = await base44.asServiceRole.entities.LandingPage.list('-created_date', 9999);
                const totalLanding = (Array.isArray(rawLanding) ? rawLanding : []).filter(lp => lp.is_indexed !== false).length;
                const landingPageCount = Math.ceil(totalLanding / LANDING_PAGE_SIZE);
                for (let i = 0; i < landingPageCount; i++) {
                    xml += `
  <sitemap><loc>${FUNC_BASE}?type=landing_pages&amp;page=${i}</loc><lastmod>${now}</lastmod></sitemap>`;
                }
            }

            xml += `\n</sitemapindex>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── STATIC PAGES ──────────────────────────────────────────────
        if (type === 'static') {
            const staticPages = [
                { path: '/', priority: 1.0, changefreq: 'daily' },
                { path: '/SiteIndex', priority: 0.9, changefreq: 'daily' },
                { path: '/About', priority: 0.8, changefreq: 'monthly' },
                { path: '/Contact', priority: 0.7, changefreq: 'monthly' },
                { path: '/FAQ', priority: 0.6, changefreq: 'monthly' },
                { path: '/JoinUs', priority: 0.9, changefreq: 'weekly' },
                { path: '/PrivacyPolicy', priority: 0.3, changefreq: 'yearly' },
                { path: '/TermsOfService', priority: 0.3, changefreq: 'yearly' },
            ];
            let xml = urlsetOpen();
            staticPages.forEach(p => {
                xml += urlEntry(`${BASE_URL}${p.path}`, null, p.changefreq, p.priority);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── BUSINESS PAGES ────────────────────────────────────────────
        if (type === 'businesses') {
            const list = await fetchAllActiveBusinesses(base44);
            let xml = urlsetOpen();
            list.forEach(b => {
                const lastMod = b.updated_date ? new Date(b.updated_date).toISOString() : (b.created_date ? new Date(b.created_date).toISOString() : null);
                const shortId = (b.id || '').slice(0, 8);
                const cleanSlug = (b.name || '').trim().replace(/\s+/g, '-').replace(/[^֐-׿a-zA-Z0-9\-]/g, '') + '-' + shortId;
                const hasImage = (b.image_urls || []).length > 0;
                const hasDesc = !!b.description;
                const hasPhone = (b.phone_numbers || []).length > 0;
                const completeness = [hasImage, hasDesc, hasPhone].filter(Boolean).length;
                const priority = completeness === 3 ? 0.9 : completeness === 2 ? 0.8 : 0.7;
                xml += urlEntry(`${BASE_URL}/b/${encodeURIComponent(cleanSlug)}`, lastMod, 'weekly', priority);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── TAXONOMY PAGES (רק קטגוריה×מיקום עם עסק אחד לפחות) ──────────
        if (type === 'taxonomy') {
            // קובץ יחיד; כתובות ישנות עם page>0 מחזירות urlset ריק
            if (page > 0) {
                return new Response(`${urlsetOpen()}\n</urlset>`, { headers: xmlHeaders() });
            }
            const businesses = await fetchAllActiveBusinesses(base44);
            const pairs = await buildTaxonomyPairs(base44, businesses);
            const slugs = pairs.slice(0, 50000).map(({ category, city }) => makeSlug(category, city));
            // כשל בשליפת התאריכים לא יפיל את ה-sitemap — הוא יוגש בלי lastmod
            const lastmods = await buildTaxonomyLastmods(base44, slugs, businesses).catch(e => { console.error('taxonomy lastmod failed:', e?.message || e); return new Map(); });
            console.log('taxonomy lastmod count:', lastmods.size, 'of', slugs.length);
            let xml = urlsetOpen();
            slugs.forEach(slug => {
                const t = lastmods.get(slug);
                xml += urlEntry(`${BASE_URL}/c/${encodeURIComponent(slug)}`, t ? new Date(t).toISOString() : null, 'weekly', 0.7);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── סוגים ישנים — הוצאו מה-sitemap (כפילויות). מחזירים urlset ריק לכתובות שגוגל כבר מכירה.
        if (type === 'joinus' || type === 'business_seo') {
            return new Response(`${urlsetOpen()}\n</urlset>`, { headers: xmlHeaders() });
        }

        // ── LANDING PAGES ──────────────────────────────────────────────
        if (type === 'landing_pages') {
            const LANDING_PAGE_SIZE = 500;
            const [allLanding, allBusinesses] = await Promise.all([
                base44.asServiceRole.entities.LandingPage.list('-updated_date', 9999),
                fetchAllActiveBusinesses(base44)
            ]);
            const landingList = (Array.isArray(allLanding) ? allLanding : []).filter(lp => lp.is_indexed !== false);
            const bizMap = new Map();
            allBusinesses.forEach(b => bizMap.set(b.id, b));
            const start = page * LANDING_PAGE_SIZE;
            const chunk = landingList.slice(start, start + LANDING_PAGE_SIZE);
            let xml = urlsetOpen();
            chunk.forEach(lp => {
                const biz = bizMap.get(lp.business_id);
                const bizSlug = makeBusinessSlug(biz?.id || lp.business_id, biz?.name);
                const lpSlug = makeLandingPageSlug(lp.name, lp.id);
                // נקודת הזחילה מכוונת לפונקציית ה-HTML השרתי כדי שגוגל יקבל את המטא-תגיות מיד;
                // ה-canonical בתוך ה-HTML מצביע לכתובת הנקייה /lp/...
                const loc = `${BASE_URL}/api/functions/landingPageMeta?b=${encodeURIComponent(bizSlug)}&amp;p=${encodeURIComponent(lpSlug)}`;
                const lastMod = lp.updated_date ? new Date(lp.updated_date).toISOString() : (lp.created_date ? new Date(lp.created_date).toISOString() : new Date().toISOString());
                xml += urlEntry(loc, lastMod, 'weekly', 0.7);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        return Response.json({ error: 'Unknown type' }, { status: 400 });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}

function urlsetOpen() {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;
}

function urlEntry(loc, lastmod, changefreq, priority) {
    return `
  <url>
    <loc>${loc}</loc>
    ${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

function xmlHeaders() {
    return {
        "Content-Type": "application/xml",
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*"
    };
}
