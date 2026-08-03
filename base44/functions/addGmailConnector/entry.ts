import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { EXTRA_CONNECTORS_KEY, getAllConnectors } from '../../shared/gmailConnectorGroups.ts';

export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
        if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

        const { connector_id, name } = await req.json();
        if (!connector_id) return Response.json({ error: 'connector_id is required' }, { status: 400 });

        const settings = await base44.asServiceRole.entities.SystemSetting.filter({ key: EXTRA_CONNECTORS_KEY });
        let extra = [];
        try { extra = JSON.parse(settings[0]?.value || '[]'); } catch { extra = []; }

        if (!extra.some((c) => c.id === connector_id)) {
            extra.push({ id: connector_id, name: name || connector_id });
        }

        const value = JSON.stringify(extra);
        if (settings[0]) {
            await base44.asServiceRole.entities.SystemSetting.update(settings[0].id, { value });
        } else {
            await base44.asServiceRole.entities.SystemSetting.create({
                key: EXTRA_CONNECTORS_KEY,
                value,
                description: 'Gmail Connectors נוספים שהוגדרו ידנית על ידי המנהל',
            });
        }

        return Response.json({ success: true, connectors: await getAllConnectors(base44) });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}