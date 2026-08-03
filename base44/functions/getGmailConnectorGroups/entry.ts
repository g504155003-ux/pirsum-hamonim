import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { GROUP_SIZE, GMAIL_CONNECTORS, getAllConnectors } from '../../shared/gmailConnectorGroups.ts';

export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
        if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

        const businesses = await base44.asServiceRole.entities.Business.list('created_date', 5000);
        const assignments = await base44.asServiceRole.entities.GmailConnectorAssignment.list('group_index', 5000);
        const groupsConfig = await base44.asServiceRole.entities.GmailConnectorGroup.list('group_index', 500);

        const assignmentByEmail = {};
        for (const a of assignments) assignmentByEmail[a.owner_email] = a.group_index || 0;

        // counts per group
        const counts = {};
        for (const email of Object.keys(assignmentByEmail)) {
            const g = assignmentByEmail[email];
            counts[g] = (counts[g] || 0) + 1;
        }

        // Assign any owner that isn't assigned yet — fills the last non-full group automatically
        const toCreate = [];
        const seen = new Set(Object.keys(assignmentByEmail));
        for (const b of businesses) {
            const email = (b.owner_email || '').trim().toLowerCase();
            if (!email || seen.has(email)) continue;
            let groupIndex = 0;
            const usedGroups = Object.keys(counts).map(Number);
            if (usedGroups.length) {
                const maxIdx = Math.max(...usedGroups);
                groupIndex = (counts[maxIdx] || 0) >= GROUP_SIZE ? maxIdx + 1 : maxIdx;
            }
            counts[groupIndex] = (counts[groupIndex] || 0) + 1;
            assignmentByEmail[email] = groupIndex;
            seen.add(email);
            toCreate.push({ owner_email: email, group_index: groupIndex });
        }
        if (toCreate.length) {
            await base44.asServiceRole.entities.GmailConnectorAssignment.bulkCreate(toCreate);
        }

        const connectorByGroup = {};
        for (const g of groupsConfig) connectorByGroup[g.group_index] = g.connector_id;

        const groupsMap = {};
        for (const b of businesses) {
            const email = (b.owner_email || '').trim().toLowerCase();
            if (!email) continue;
            const gi = assignmentByEmail[email];
            if (gi === undefined) continue;
            if (!groupsMap[gi]) groupsMap[gi] = { group_index: gi, emails: [], businesses: [] };
            if (!groupsMap[gi].emails.includes(email)) groupsMap[gi].emails.push(email);
            groupsMap[gi].businesses.push({ id: b.id, name: b.name, owner_email: email, is_active: !!b.is_active });
        }

        const groups = Object.values(groupsMap)
            .sort((a, b) => a.group_index - b.group_index)
            .map((g) => ({
                ...g,
                connector_id: connectorByGroup[g.group_index] || GMAIL_CONNECTORS[g.group_index]?.id || '',
            }));

        return Response.json({ groups, group_size: GROUP_SIZE, connectors: await getAllConnectors(base44) });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}