import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

import { resolveConnectorIdForUser } from '../../shared/gmailConnectorGroups.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const connectorId = await resolveConnectorIdForUser(base44, user.email);
        const { accessToken, connectionConfig } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(connectorId);

        if (!accessToken) return Response.json({ connected: false });

        return Response.json({ connected: true, email: connectionConfig?.email || user.email });

    } catch (error) {
        return Response.json({ connected: false });
    }
});