import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_analytics');

        const body = await req.json().catch(() => ({}));
        const { propertyId, startDate = '30daysAgo', endDate = 'today', metrics, dimensions } = body;

        if (!propertyId) {
            return Response.json({ error: 'Missing propertyId' }, { status: 400 });
        }

        // Run Report
        const reportRes = await fetch(
            `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    dateRanges: [{ startDate, endDate }],
                    metrics: metrics || [
                        { name: 'sessions' },
                        { name: 'activeUsers' },
                        { name: 'newUsers' },
                        { name: 'bounceRate' },
                        { name: 'averageSessionDuration' },
                        { name: 'screenPageViews' },
                    ],
                    dimensions: dimensions || [{ name: 'date' }],
                    orderBys: [{ dimension: { dimensionName: 'date' }, desc: false }],
                    limit: 90,
                })
            }
        );

        const reportData = await reportRes.json();
        if (!reportRes.ok) {
            return Response.json({ error: reportData.error?.message || 'Analytics API error', details: reportData }, { status: reportRes.status });
        }

        return Response.json({ success: true, data: reportData });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});