import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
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
            const TAXONOMY_PAGES = 50; // 50 pages × 500 = 25,000 URLs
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

            for (let i = 0; i < TAXONOMY_PAGES; i++) {
                xml += `
  <sitemap>
    <loc>${funcBase}?type=taxonomy&amp;page=${i}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
  </sitemap>`;
            }

            xml += `\n</sitemapindex>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── STATIC PAGES ──────────────────────────────────────────────
        if (type === 'static') {
            const staticPages = [
                { path: '/', priority: 1.0, changefreq: 'daily' },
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
                const cleanSlug = (b.name || '').trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '') + '-' + b.id;
                const hasImage = (b.image_urls || []).length > 0;
                const hasDesc = !!b.description;
                const hasPhone = (b.phone_numbers || []).length > 0;
                const completeness = [hasImage, hasDesc, hasPhone].filter(Boolean).length;
                const priority = completeness === 3 ? 0.9 : completeness === 2 ? 0.8 : 0.7;
                xml += urlEntry(`${baseUrl}/Business?slug=${encodeURIComponent(cleanSlug)}`, lastMod, 'weekly', priority);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        // ── TAXONOMY PAGES (CategoryCityPage) ─────────────────────────
        // Each page fetches 500 records using created_date sort + different sort direction per page pair
        if (type === 'taxonomy') {
            const PAGE_SIZE = 500;
            // Alternate sort direction to get different slices
            const sortDir = page % 2 === 0 ? '-created_date' : 'created_date';
            const skip = Math.floor(page / 2) * PAGE_SIZE;

            let rawPages;
            if (skip === 0) {
                rawPages = await base44.asServiceRole.entities.CategoryCityPage.list(sortDir, PAGE_SIZE);
            } else {
                // Fetch skip+PAGE_SIZE and slice
                const all = await base44.asServiceRole.entities.CategoryCityPage.list(sortDir, skip + PAGE_SIZE);
                const arr = Array.isArray(all) ? all : [];
                rawPages = arr.slice(skip);
            }

            const chunk = Array.isArray(rawPages) ? rawPages : [];

            let xml = urlsetOpen();
            chunk.forEach(p => {
                if (!p.slug) return;
                const loc = `${baseUrl}/CategoryCity?slug=${encodeURIComponent(p.slug)}`;
                const lastMod = p.updated_date ? new Date(p.updated_date).toISOString() : new Date(p.created_date).toISOString();
                const priority = (p.business_count || 0) > 0 ? 0.8 : 0.5;
                xml += urlEntry(loc, lastMod, 'weekly', priority);
            });
            xml += `\n</urlset>`;
            return new Response(xml, { headers: xmlHeaders() });
        }

        return Response.json({ error: 'Unknown type' }, { status: 400 });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});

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
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*"
    };
}