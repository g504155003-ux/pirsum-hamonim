import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6acebe32263656cf7ae6ab77';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    try {
      const conn = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
      if (conn && conn.accessToken) {
        return Response.json({ connected: true });
      }
      return Response.json({ connected: false });
    } catch {
      return Response.json({ connected: false });
    }
  } catch (error) {
    return Response.json({ connected: false });
  }
}