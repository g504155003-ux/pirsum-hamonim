import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);
        const baseUrl = "https://pirsum-hamonim.com";

        // Static Pages
        const staticPages = [
            { path: '/', priority: 1.0, changefreq: 'daily' },
            { path: '/About', priority: 0.8, changefreq: 'monthly' },
            { path: '/Contact', priority: 0.7, changefreq: 'monthly' },
            { path: '/FAQ', priority: 0.6, changefreq: 'monthly' },
            { path: '/PrivacyPolicy', priority: 0.3, changefreq: 'yearly' },
            { path: '/TermsOfService', priority: 0.3, changefreq: 'yearly' },
        ];

        // Fetch active businesses + CategoryCity pages
        const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true }, '-updated_date', 1000);
        const categoryCityPages = await base44.asServiceRole.entities.CategoryCityPage.list('-updated_date', 5000);

        let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

        // Static pages
        staticPages.forEach(page => {
            xml += `
  <url>
    <loc>${baseUrl}${page.path}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
        });

        // Business pages - clean slug URLs
        businesses.forEach(business => {
            const lastMod = business.updated_date
                ? new Date(business.updated_date).toISOString()
                : new Date(business.created_date).toISOString();

            const cleanSlug = (business.name || '').trim()
                .replace(/\s+/g, '-')
                .replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '') + '-' + business.id;

            const hasImage = (business.image_urls || []).length > 0;
            const hasDescription = !!(business.description);
            const hasPhone = (business.phone_numbers || []).length > 0;
            const completeness = [hasImage, hasDescription, hasPhone].filter(Boolean).length;
            const priority = completeness === 3 ? '0.9' : completeness === 2 ? '0.8' : '0.7';

            xml += `
  <url>
    <loc>${baseUrl}/Business?slug=${encodeURIComponent(cleanSlug)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
        });

        // CategoryCity landing pages
        categoryCityPages.forEach(page => {
            const lastMod = page.updated_date
                ? new Date(page.updated_date).toISOString()
                : new Date(page.created_date).toISOString();
            const priority = page.business_count > 0 ? '0.8' : '0.5';
            xml += `
  <url>
    <loc>${baseUrl}/CategoryCity?slug=${encodeURIComponent(page.slug)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
            // Also add JoinUs page for each category+city
            xml += `
  <url>
    <loc>${baseUrl}/JoinUs?category=${encodeURIComponent(page.category)}&amp;city=${encodeURIComponent(page.city)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`;
        });

        xml += `
</urlset>`;

        return new Response(xml, {
            headers: {
                "Content-Type": "application/xml",
                "Cache-Control": "public, max-age=3600",
                "Access-Control-Allow-Origin": "*"
            }
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});