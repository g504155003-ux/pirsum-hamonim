/**
 * getSearchConsoleByCountry — מחזיר פילוח קליקים והופעות לפי מדינה מ-Search Console.
 * רק לאדמין.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.27';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_search_console');

    // קבלת רשימת האתרים המאומתים בחשבון
    const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const sitesData = await sitesRes.json();
    const sites = (sitesData.siteEntry || []).filter(s =>
      s.permissionLevel !== 'siteUnverifiedUser'
    );

    if (!sites.length) {
      return Response.json({ error: 'No verified sites found in Search Console' }, { status: 404 });
    }

    // טווח תאריכים — 30 הימים האחרונים
    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    // עבור כל אתר — שאילתה לפי מדינה
    const results = [];
    for (const site of sites) {
      const siteUrl = site.siteUrl;
      const queryRes = await fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions: ['country'],
            rowLimit: 25
          })
        }
      );
      const queryData = await queryRes.json();
      const rows = (queryData.rows || []).map(r => ({
        country: r.keys[0],
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position
      }));

      const totalClicks = rows.reduce((s, r) => s + r.clicks, 0);
      const totalImpressions = rows.reduce((s, r) => s + r.impressions, 0);

      // שאילתה נוספת — דפים שאמריקאים נכנסים אליהם
      const usaPagesRes = await fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions: ['page'],
            dimensionFilterGroups: [{ filters: [{ dimension: 'country', operator: 'equals', expression: 'usa' }] }],
            rowLimit: 20
          })
        }
      );
      const usaPagesData = await usaPagesRes.json();
      const usaPages = (usaPagesData.rows || []).map(r => ({
        page: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position
      }));

      // שאילתות שאמריקאים מחפשים
      const usaQueriesRes = await fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions: ['query'],
            dimensionFilterGroups: [{ filters: [{ dimension: 'country', operator: 'equals', expression: 'usa' }] }],
            rowLimit: 20
          })
        }
      );
      const usaQueriesData = await usaQueriesRes.json();
      const usaQueries = (usaQueriesData.rows || []).map(r => ({
        query: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position
      }));

      results.push({
        site: siteUrl,
        startDate,
        endDate,
        totalClicks,
        totalImpressions,
        countries: rows,
        usaPages,
        usaQueries
      });
    }

    return Response.json({ results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});