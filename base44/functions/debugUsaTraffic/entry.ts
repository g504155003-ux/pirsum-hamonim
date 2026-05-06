import { createClientFromRequest } from 'npm:@base44/sdk@0.8.27';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');
    const siteUrl = 'sc-domain:pirsum-hamonim.com';
    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const fetchData = async (dimensions, country) => {
      const res = await fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startDate, endDate, dimensions,
            dimensionFilterGroups: country ? [{ filters: [{ dimension: 'country', operator: 'equals', expression: country }] }] : [],
            rowLimit: 20
          })
        }
      );
      return res.json();
    };

    const usaTotals = await fetchData(['country'], 'usa');
    const usaPages = await fetchData(['page'], 'usa');
    const usaQueries = await fetchData(['query'], 'usa');

    return Response.json({
      usaTotals: usaTotals.rows || [],
      usaPages: (usaPages.rows || []).map(r => ({ page: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position })),
      usaQueries: (usaQueries.rows || []).map(r => ({ query: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position }))
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});