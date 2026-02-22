import { createClient } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    // Allow CORS and handle OPTIONS preflight
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClient({ appId: Deno.env.get("BASE44_APP_ID") });
        const baseUrl = "https://pirsum-hamonim.com";

        // Static Pages
        const staticPages = [
            { path: '/', priority: 1.0, changefreq: 'daily' },
            { path: '/About', priority: 0.8, changefreq: 'monthly' },
            { path: '/Contact', priority: 0.8, changefreq: 'monthly' },
            { path: '/Directory', priority: 0.9, changefreq: 'daily' },
            { path: '/Search', priority: 0.9, changefreq: 'daily' },
            { path: '/Favorites', priority: 0.5, changefreq: 'monthly' },
            { path: '/FAQ', priority: 0.6, changefreq: 'monthly' },
            { path: '/PrivacyPolicy', priority: 0.3, changefreq: 'yearly' },
            { path: '/TermsOfService', priority: 0.3, changefreq: 'yearly' },
            { path: '/AccessibilityStatement', priority: 0.3, changefreq: 'yearly' },
        ];

        // Fetch Data in Parallel (using service role - no auth required)
        const [businesses, categories, cities] = await Promise.all([
            base44.asServiceRole.entities.Business.filter({ is_active: true }, '-updated_date', 1000),
            base44.asServiceRole.entities.Category.list(),
            base44.asServiceRole.entities.City.list()
        ]);

        let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

        // Add Static Pages
        staticPages.forEach(page => {
            xml += `
  <url>
    <loc>${baseUrl}${page.path}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
        });

        // Add Categories
        categories?.forEach(cat => {
            xml += `
  <url>
    <loc>${baseUrl}/Search?category=${encodeURIComponent(cat.name)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
        });

         // Add Cities
         cities?.forEach(city => {
            xml += `
  <url>
    <loc>${baseUrl}/Search?city=${encodeURIComponent(city.name)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
        });

        // Add Business Pages
        businesses.forEach(business => {
            const lastMod = business.updated_date ? new Date(business.updated_date).toISOString() : new Date(business.created_date).toISOString();
            
            let slug = '';
            if (business.name) {
                const cleanName = business.name.trim().replace(/\s+/g, '-');
                slug = `&amp;name=${encodeURIComponent(cleanName)}`;
            }

            xml += `
  <url>
    <loc>${baseUrl}/Business?id=${business.id}${slug}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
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