import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_analytics');

        // List GA4 properties via Admin API
        const res = await fetch(
            'https://analyticsadmin.googleapis.com/v1beta/accountSummaries',
            {
                headers: { 'Authorization': `Bearer ${accessToken}` }
            }
        );

        const data = await res.json();
        if (!res.ok) {
            return Response.json({ error: data.error?.message || 'Admin API error', details: data }, { status: res.status });
        }

        return Response.json({ success: true, data });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});