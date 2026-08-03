import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

import { resolveConnectorIdForUser } from '../../shared/gmailConnectorGroups.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const connectorId = await resolveConnectorIdForUser(base44, user.email);
        const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(connectorId);

        const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (!profileRes.ok) return Response.json({ connected: false });

        const profile = await profileRes.json();
        return Response.json({ connected: true, email: profile.emailAddress });

    } catch (error) {
        return Response.json({ connected: false });
    }
});