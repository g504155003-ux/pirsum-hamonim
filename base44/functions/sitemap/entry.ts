import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

// רשימת ערים וקטגוריות — אותו נתון כמו ב-bulkCreateCategoryPages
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

function makeSlug(category, city) {
    return `${category}-${city}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
}

function makeBusinessSlug(id, name) {
    if (!id) return '';
    const shortId = id.slice(0, 8);
    if (!name) return shortId;
    const cleanName = name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
    return `${cleanName}-${shortId}`;
}

function makeLandingPageSlug(pageName, landingPageId) {
    if (!landingPageId) return '';
    const baseName = (pageName || 'דף נחיתה').trim() || 'דף נחיתה';
    const cleanName = baseName.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
    return `${cleanName}-${landingPageId}`;
}

function buildAllLocations(extraCities = [], extraNeighborhoods = []) {
    const allCities = [...new Set([...MAIN_CITIES, ...extraCities])];
    const locs = [];
    for (const city of allCities) {
        locs.push(city);
        const hardHoods = CITY_NEIGHBORHOODS[city] || [];
        const extraHoods = extraNeighborhoods.filter(n => n.parent_city === city).map(n => n.name);
        for (const hood of [...new Set([...hardHoods, ...extraHoods])]) {
            locs.push(hood);
        }
    }
    return locs;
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
        const baseUrl = "https://pirsum-hamonim.com";
        const funcBase = "https://pirsum-hamonim.com/api/functions/sitemap";

        // ── SITEMAP INDEX ─────────────────────────────────────────────
        if (!type) {
            // חשב כמה taxonomy pages נדרשים
            const [categories, menuConfigData] = await Promise.all([
                base44.asServiceRole.entities.Category.list(),
                base44.asServiceRole.entities.MenuConfig.filter({ is_active: true }).catch(() => [])
            ]);
            const extraCats = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'category').map(i => i.name);
            const extraCities = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'city').map(i => i.name);
            const extraNeighborhoods = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'neighborhood');
            const catNames = [...new Set([...(Array.isArray(categories) ? categories : []).map(c => c.name), ...extraCats])].filter(Boolean);
            const catCount = catNames.length;
            const allLocations = buildAllLocations(extraCities, extraNeighborhoods);
            const totalCombos = catCount * allLocations.length;
            const PAGE_SIZE = 500;
            const taxonomyPageCount = Math.ceil(totalCombos / PAGE_SIZE);

            let xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${funcBase}?type=static</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${funcBase}?type=businesses</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>`;

            for (let i = 0; i < taxonomyPageCount; i++) {
                xml += `
  <sitemap>
    <loc>${funcBase}?type=taxonomy&amp;page=${i}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>`;
            }

            // דפי JoinUs לפי קטגוריה×עיר (אותן קומבינציות כמו taxonomy)
            const joinusPageCount = Math.ceil(totalCombos / PAGE_SIZE);
            for (let i = 0; i < joinusPageCount; i++) {
                xml += `
  <sitemap>
    <loc>${funcBase}?type=joinus&amp;page=${i}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>`;
            }

            // דפי SEO של עסקים (BusinessSeoPage)
            const seoCount = await base44.asServiceRole.entities.BusinessSeoPage.list('-created_date', 1).then(r => r.length > 0 ? 1 : 0).catch(() => 0);
            if (seoCount > 0) {
                const SEO_PAGE_SIZE = 500;
                const totalSeoPages = await base44.asServiceRole.entities.BusinessSeoPage.filter({ is_active: true }, 'slug', 1).then(() => null).catch(() => null);
                // נחשב את מספר הדפים מהסה"כ
                const allSeoPages = await base44.asServiceRole.entities.BusinessSeoPage.filter({ is_active: true }, 'slug', 9999);
                const totalSeo = Array.isArray(allSeoPages) ? allSeoPages.length : 0;
                const seoPageCount = Math.ceil(totalSeo / SEO_PAGE_SIZE);
                for (let i = 0; i < seoPageCount; i++) {
                    xml += `
  <sitemap>
    <loc>${funcBase}?type=business_seo&amp;page=${i}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>`;
                }
            }

            // דפי נחיתה (LandingPage) — כל דפי הנחיתה שנוצרו
            const landingSample = await base44.asServiceRole.entities.LandingPage.list('-created_date', 1).catch(() => []);
            if (Array.isArray(landingSample) && landingSample.length > 0) {
                const LANDING_PAGE_SIZE = 500;
                const allLanding = await base44.asServiceRole.entities.LandingPage.list('-created_date', 9999);
                const totalLanding = Array.isArray(allLanding) ? allLanding.length : 0;
                const landingPageCount = Math.ceil(totalLanding / LANDING_PAGE_SIZE);
                for (let i = 0; i < landingPageCount; i++) {
                    xml += `
  <sitemap>
    <loc>${funcBase}?type=landing_pages&amp;page=${i}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>`;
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
                xml += urlEntry(`${baseUrl}${p.path}`, null, p.changefreq, p.priority);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── BUSINESS PAGES ────────────────────────────────────────────
        if (type === 'businesses') {
            const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true }, '-updated_date', 5000);
            const list = Array.isArray(businesses) ? businesses : [];
            let xml = urlsetOpen();
            list.forEach(b => {
                const lastMod = b.updated_date ? new Date(b.updated_date).toISOString() : new Date(b.created_date).toISOString();
                const shortId = (b.id || '').slice(0, 8);
                const cleanSlug = (b.name || '').trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '') + '-' + shortId;
                const hasImage = (b.image_urls || []).length > 0;
                const hasDesc = !!b.description;
                const hasPhone = (b.phone_numbers || []).length > 0;
                const completeness = [hasImage, hasDesc, hasPhone].filter(Boolean).length;
                const priority = completeness === 3 ? 0.9 : completeness === 2 ? 0.8 : 0.7;
                xml += urlEntry(`${baseUrl}/b/${encodeURIComponent(cleanSlug)}`, lastMod, 'weekly', priority);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── TAXONOMY PAGES ─────────────────────────────────────────────
        if (type === 'taxonomy') {
            const PAGE_SIZE = 500;

            const [categories, menuConfigData] = await Promise.all([
                base44.asServiceRole.entities.Category.list(),
                base44.asServiceRole.entities.MenuConfig.filter({ is_active: true }).catch(() => [])
            ]);
            const extraCats = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'category').map(i => i.name);
            const extraCities = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'city').map(i => i.name);
            const extraNeighborhoods = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'neighborhood');
            const catNames = [...new Set([...(Array.isArray(categories) ? categories : []).map(c => c.name), ...extraCats])].filter(Boolean);

            const allLocations = buildAllLocations(extraCities, extraNeighborhoods);

            // בנה את כל הקומבינציות
            const allCombos = [];
            for (const cat of catNames) {
                for (const loc of allLocations) {
                    allCombos.push({ category: cat, city: loc });
                }
            }

            const start = page * PAGE_SIZE;
            const chunk = allCombos.slice(start, start + PAGE_SIZE);

            let xml = urlsetOpen();
            chunk.forEach(({ category, city }) => {
                const slug = makeSlug(category, city);
                // Use clean /c/:slug path (canonical) instead of query param
                const loc = `${baseUrl}/c/${encodeURIComponent(slug)}`;
                xml += urlEntry(loc, null, 'weekly', 0.6);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── JOINUS PAGES (קטגוריה×עיר) ────────────────────────────────
        if (type === 'joinus') {
            const PAGE_SIZE = 500;

            const [categories, menuConfigData] = await Promise.all([
                base44.asServiceRole.entities.Category.list(),
                base44.asServiceRole.entities.MenuConfig.filter({ is_active: true }).catch(() => [])
            ]);
            const extraCats = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'category').map(i => i.name);
            const extraCities = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'city').map(i => i.name);
            const extraNeighborhoods = (Array.isArray(menuConfigData) ? menuConfigData : []).filter(i => i.type === 'neighborhood');
            const catNames = [...new Set([...(Array.isArray(categories) ? categories : []).map(c => c.name), ...extraCats])].filter(Boolean);

            const allLocations = buildAllLocations(extraCities, extraNeighborhoods);

            const allCombos = [];
            for (const cat of catNames) {
                for (const loc of allLocations) {
                    allCombos.push({ category: cat, city: loc });
                }
            }

            const start = page * PAGE_SIZE;
            const chunk = allCombos.slice(start, start + PAGE_SIZE);

            let xml = urlsetOpen();
            chunk.forEach(({ category, city }) => {
                const catSlug = category.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
                const citySlug = city.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
                const loc = `${baseUrl}/JoinUs/${encodeURIComponent(catSlug)}/${encodeURIComponent(citySlug)}`;
                xml += urlEntry(loc, null, 'weekly', 0.7);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── BUSINESS SEO PAGES ─────────────────────────────────────────
        if (type === 'business_seo') {
            const SEO_PAGE_SIZE = 500;
            const allSeoPages = await base44.asServiceRole.entities.BusinessSeoPage.filter({ is_active: true }, 'slug', 9999);
            const list = Array.isArray(allSeoPages) ? allSeoPages : [];
            const start = page * SEO_PAGE_SIZE;
            const chunk = list.slice(start, start + SEO_PAGE_SIZE);

            let xml = urlsetOpen();
            chunk.forEach(p => {
                if (!p.business_slug || !p.category || !p.city) return;
                const bizSlug = encodeURIComponent((p.business_slug || '').trim());
                const catSlug = encodeURIComponent((p.category || '').trim().replace(/\s+/g, '-'));
                const citySlug = encodeURIComponent((p.city || '').trim().replace(/\s+/g, '-'));
                const loc = `${baseUrl}/${bizSlug}/${catSlug}/${citySlug}`;
                const lastMod = p.updated_date ? new Date(p.updated_date).toISOString() : new Date().toISOString();
                xml += urlEntry(loc, lastMod, 'weekly', 0.8);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── LANDING PAGES ──────────────────────────────────────────────
        if (type === 'landing_pages') {
            const LANDING_PAGE_SIZE = 500;
            const [allLanding, allBusinesses] = await Promise.all([
                base44.asServiceRole.entities.LandingPage.list('-updated_date', 9999),
                base44.asServiceRole.entities.Business.list('-updated_date', 5000)
            ]);
            const landingList = Array.isArray(allLanding) ? allLanding : [];
            const bizMap = new Map();
            (Array.isArray(allBusinesses) ? allBusinesses : []).forEach(b => bizMap.set(b.id, b));
            const start = page * LANDING_PAGE_SIZE;
            const chunk = landingList.slice(start, start + LANDING_PAGE_SIZE);
            let xml = urlsetOpen();
            chunk.forEach(lp => {
                const biz = bizMap.get(lp.business_id);
                const bizSlug = makeBusinessSlug(biz?.id || lp.business_id, biz?.name);
                const lpSlug = makeLandingPageSlug(lp.name, lp.id);
                const loc = `${baseUrl}/lp/${encodeURIComponent(bizSlug)}/${encodeURIComponent(lpSlug)}`;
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