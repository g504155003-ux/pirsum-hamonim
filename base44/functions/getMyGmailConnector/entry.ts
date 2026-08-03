import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { resolveConnectorIdForUser, DEFAULT_CONNECTOR_ID } from '../../shared/gmailConnectorGroups.ts';

export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const connectorId = await resolveConnectorIdForUser(base44, user.email);
        return Response.json({ connector_id: connectorId });
    } catch (error) {
        return Response.json({ connector_id: DEFAULT_CONNECTOR_ID, error: error.message });
    }
}