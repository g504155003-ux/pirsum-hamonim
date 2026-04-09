/**
 * getSearchConsoleCoverage
 * שולף נתוני Coverage (אינדוקס) מ-Google Search Console
 * כולל דפים שנדחו, לא נסרקו, שגיאות וכו'
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  const user = await base44.auth.me();
  if (!user || user.role !== 'admin') {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { siteUrl, inspectUrl } = await req.json().catch(() => ({}));

  const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');
  const headers = { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' };

  // קבל אתר
  let site = siteUrl;
  if (!site) {
    const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers });
    const sitesData = await sitesRes.json();
    const sites = sitesData.siteEntry || [];
    site = sites.find(s => s.siteUrl.startsWith('sc-domain:'))?.siteUrl || sites[0]?.siteUrl;
    if (!site) return Response.json({ error: 'No sites found' }, { status: 404 });
  }

  // אם ביקשו בדיקת URL ספציפי
  if (inspectUrl) {
    const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST',
      headers,
      body: JSON.stringify({ inspectionUrl: inspectUrl, siteUrl: site }),
    });
    const data = await res.json();
    return Response.json({ site, inspectResult: data });
  }

  // שלוף נתוני Search Analytics מהשנה האחרונה כדי לאסוף את כל הדפים שנראו
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 365);
  const fmt = d => d.toISOString().split('T')[0];

  // בקשה 1: דפים עם קליקים/חשיפות (מאונדקסים)
  const fetchPages = async (startRow = 0) => {
    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          startDate: fmt(startDate),
          endDate: fmt(endDate),
          dimensions: ['page'],
          rowLimit: 25000,
          startRow,
        }),
      }
    );
    return res.json();
  };

  // שלוף עד 25000 דפים
  const page1 = await fetchPages(0);
  const allRows = page1.rows || [];

  // סטטיסטיקות מהיר
  const indexedPages = allRows.map(r => ({
    url: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
  }));

  // שלוף sitemap URLs לדעת מה **היה אמור** להיות מאונדקס
  const sitemapsRes = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps`,
    { headers }
  );
  const sitemapsData = await sitemapsRes.json();
  const sitemaps = sitemapsData.sitemap || [];

  // חשב דפים שנשלחו ב-sitemap אבל לא מאונדקסים
  let totalSubmitted = 0;
  let totalIndexedInSitemap = 0;
  const sitemapDetails = sitemaps.map(sm => {
    const submitted = parseInt(sm.contents?.[0]?.submitted || '0');
    const indexed = parseInt(sm.contents?.[0]?.indexed || '0');
    totalSubmitted += submitted;
    totalIndexedInSitemap += indexed;
    return {
      path: sm.path,
      lastSubmitted: sm.lastSubmitted,
      lastDownloaded: sm.lastDownloaded,
      isPending: sm.isPending,
      errors: parseInt(sm.errors || '0'),
      warnings: parseInt(sm.warnings || '0'),
      submitted,
      indexed,
      notIndexed: submitted - indexed,
    };
  });

  // דפים שיש להם ZERO קליקים וחשיפות = לא מקבלים תנועה אורגנית
  const noTrafficPages = indexedPages.filter(p => p.clicks === 0 && p.impressions === 0);
  const hasTrafficPages = indexedPages.filter(p => p.impressions > 0);

  // Summary
  const summary = {
    site,
    totalPagesWithTraffic: hasTrafficPages.length,
    totalPagesNoTraffic: noTrafficPages.length,
    totalFoundByGoogle: indexedPages.length,
    sitemapSubmitted: totalSubmitted,
    sitemapIndexed: totalIndexedInSitemap,
    sitemapNotIndexed: totalSubmitted - totalIndexedInSitemap,
    coverageGap: totalSubmitted > 0 ? Math.round(((totalSubmitted - totalIndexedInSitemap) / totalSubmitted) * 100) : 0,
  };

  return Response.json({
    summary,
    sitemaps: sitemapDetails,
    indexedPages,
    hasTrafficPages: hasTrafficPages.slice(0, 500),
    noTrafficPages: noTrafficPages.slice(0, 500),
  });
});