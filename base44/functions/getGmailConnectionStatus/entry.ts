import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const CONNECTOR_ID = '69db99c0c85742b338b6e259';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

        // Verify token works by fetching user profile
        const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (!profileRes.ok) {
            return Response.json({ connected: false });
        }

        const profile = await profileRes.json();
        return Response.json({ connected: true, email: profile.emailAddress });

    } catch (error) {
        return Response.json({ connected: false });
    }
});