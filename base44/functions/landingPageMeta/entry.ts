import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { extractSeoFromConfig } from '../../shared/landingPageSeo.ts';
import { makeBusinessSlug, makeLandingPageSlug, extractLandingPageIdFromSlug } from '../../shared/landingPageSlugs.ts';

const BASE = 'https://pirsum-hamonim.com';

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export default async function (req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    let body = {};
    try {
      if (req.method === 'POST' && req.headers.get('content-type')?.includes('application/json')) {
        body = await req.json();
      }
    } catch {
      body = {};
    }
    const bSlug = url.searchParams.get('b') || body.b;
    const pSlug = url.searchParams.get('p') || body.p;
    if (!bSlug || !pSlug) {
      return new Response('Missing b/p params', { status: 400 });
    }
    const landingPageId = extractLandingPageIdFromSlug(pSlug);
    if (!landingPageId) {
      return new Response('Invalid page slug', { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const pages = await base44.asServiceRole.entities.LandingPage.filter({ id: landingPageId });
    const lp = Array.isArray(pages) ? pages[0] : null;
    if (!lp) {
      return new Response('Landing page not found', { status: 404 });
    }
    const bizArr = await base44.asServiceRole.entities.Business.filter({ id: lp.business_id });
    const business = Array.isArray(bizArr) ? bizArr[0] : null;

    let config = null;
    try {
      config = lp.config ? JSON.parse(lp.config) : null;
    } catch {
      config = null;
    }

    const seoFields = {
      seo_title: lp.seo_title,
      seo_description: lp.seo_description,
      seo_image: lp.seo_image,
    };
    const seo = extractSeoFromConfig(config || { blocks: [] }, business, seoFields);
    const isIndexed = lp.is_indexed !== false; // ברירת מחדל: כן
    const robots = isIndexed ? 'index, follow' : 'noindex, nofollow';

    const bizSlug = makeBusinessSlug(business?.id || lp.business_id, business?.name);
    const pageSlug = makeLandingPageSlug(lp.name, lp.id);
    const cleanUrl = `${BASE}/lp/${encodeURIComponent(bizSlug)}/${encodeURIComponent(pageSlug)}`;

    const bizName = business?.name || seo.title;
    const bizDesc = business?.description || '';
    const phone = business?.phone_numbers?.[0]?.number || '';
    const addr = business?.addresses?.[0];
    const addressStr = addr ? [addr.city, addr.street, addr.number].filter(Boolean).join(' ') : (business?.locations || []).join(', ');
    const cats = (business?.categories || []).join(', ');

    const bodyParts = [
      `<h1>${esc(seo.title)}</h1>`,
      `<p>${esc(seo.description)}</p>`,
      `<p><strong>${esc(bizName)}</strong>${bizDesc ? ' — ' + esc(bizDesc) : ''}</p>`,
      phone ? `<p>טלפון: ${esc(phone)}</p>` : '',
      addressStr ? `<p>כתובת: ${esc(addressStr)}</p>` : '',
      cats ? `<p>תחומים: ${esc(cats)}</p>` : '',
      `<p><a href="${esc(cleanUrl)}">צפייה בדף הנחיתה המלא</a></p>`,
    ].filter(Boolean).join('\n');

    const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(seo.title)}</title>
<meta name="description" content="${esc(seo.description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${esc(cleanUrl)}">
<meta property="og:title" content="${esc(seo.title)}">
<meta property="og:description" content="${esc(seo.description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(cleanUrl)}">
<meta property="og:locale" content="he_IL">
${seo.image ? `<meta property="og:image" content="${esc(seo.image)}">` : ''}
<script type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>
</head>
<body>
${bodyParts}
</body>
</html>`;

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}