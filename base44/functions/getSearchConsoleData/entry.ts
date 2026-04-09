/**
 * getSearchConsoleData
 * מחזיר נתוני Search Console: ביצועים, אינדוקס, ודפים לא מפורסמים
 * payload: { type: 'performance' | 'indexing' | 'sitemaps', siteUrl?, days? }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  const user = await base44.auth.me();
  if (!user || user.role !== 'admin') {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { type = 'performance', siteUrl, days = 28 } = await req.json().catch(() => ({}));

  const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');

  const headers = { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' };

  // שלב 1: קבל רשימת אתרים אם לא סופק
  let site = siteUrl;
  if (!site) {
    const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers });
    const sitesData = await sitesRes.json();
    const sites = sitesData.siteEntry || [];
    if (!sites.length) return Response.json({ error: 'No sites found in Search Console' }, { status: 404 });
    // העדף sc-domain אחרת קח את הראשון
    site = sites.find(s => s.siteUrl.startsWith('sc-domain:'))?.siteUrl || sites[0].siteUrl;
  }

  const encodedSite = encodeURIComponent(site);

  if (type === 'performance') {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const fmt = d => d.toISOString().split('T')[0];

    const body = {
      startDate: fmt(startDate),
      endDate: fmt(endDate),
      dimensions: ['page'],
      rowLimit: 500,
    };

    const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return Response.json({ site, type: 'performance', rows: data.rows || [] });
  }

  if (type === 'indexing') {
    // URL Inspection לא תומך ב-bulk — נשתמש ב-Sitemaps + Coverage API
    // נשתמש ב-searchAnalytics עם dimension=page כדי לזהות דפים עם/בלי תנועה
    // ונשתמש ב-sitemaps כדי לדעת אילו דפים הוגשו
    const sitemapsRes = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps`, { headers });
    const sitemapsData = await sitemapsRes.json();
    const sitemaps = sitemapsData.sitemap || [];

    // קבל דפים מ-Search Analytics (אלו שנסרקו ויש להם נתונים)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);
    const fmt = d => d.toISOString().split('T')[0];

    const perfRes = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        startDate: fmt(startDate),
        endDate: fmt(endDate),
        dimensions: ['page'],
        rowLimit: 1000,
      }),
    });
    const perfData = await perfRes.json();
    const indexedPages = (perfData.rows || []).map(r => ({
      url: r.keys[0],
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: r.ctr,
      position: r.position,
    }));

    return Response.json({
      site,
      type: 'indexing',
      sitemaps: sitemaps.map(s => ({
        path: s.path,
        lastSubmitted: s.lastSubmitted,
        isPending: s.isPending,
        lastDownloaded: s.lastDownloaded,
        warnings: s.warnings,
        errors: s.errors,
        contents: s.contents,
      })),
      indexedPages,
      totalIndexedPages: indexedPages.length,
    });
  }

  if (type === 'inspect') {
    // URL Inspection API — בדיקת URL ספציפי
    const { inspectUrl } = await req.json().catch(() => ({}));
    if (!inspectUrl) return Response.json({ error: 'inspectUrl required' }, { status: 400 });

    const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST',
      headers,
      body: JSON.stringify({ inspectionUrl: inspectUrl, siteUrl: site }),
    });
    const data = await res.json();
    return Response.json({ site, type: 'inspect', result: data });
  }

  if (type === 'sites') {
    const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers });
    const sitesData = await sitesRes.json();
    return Response.json({ sites: sitesData.siteEntry || [] });
  }

  return Response.json({ error: 'Unknown type' }, { status: 400 });
});