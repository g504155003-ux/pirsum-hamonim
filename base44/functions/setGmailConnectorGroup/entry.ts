import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { GMAIL_CONNECTORS } from '../../shared/gmailConnectorGroups.ts';

export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
        if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

        const { group_index, connector_id } = await req.json();
        if (group_index === undefined || !connector_id) {
            return Response.json({ error: 'Missing group_index or connector_id' }, { status: 400 });
        }

        const connectorName = GMAIL_CONNECTORS.find((c) => c.id === connector_id)?.name || '';
        const existing = await base44.asServiceRole.entities.GmailConnectorGroup.filter({ group_index });

        if (existing.length > 0) {
            await base44.asServiceRole.entities.GmailConnectorGroup.update(existing[0].id, {
                connector_id, connector_name: connectorName,
            });
        } else {
            await base44.asServiceRole.entities.GmailConnectorGroup.create({
                group_index, connector_id, connector_name: connectorName,
            });
        }

        return Response.json({ success: true });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}