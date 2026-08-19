import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// קורא את הגדרת המערכת use_gmail_for_promotion דרך asServiceRole (עוקף RLS)
// כדי שכל בעל עסק — ולא רק מנהל — יקבל תשובה זהה לזו שהמנהל מקבל.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const settings = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'use_gmail_for_promotion' });
    const is_enabled = settings?.[0]?.is_enabled === true;
    return Response.json({ is_enabled });
  } catch (error) {
    return Response.json({ is_enabled: false, error: error.message }, { status: 500 });
  }
}