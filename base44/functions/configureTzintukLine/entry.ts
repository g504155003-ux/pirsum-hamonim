// One-time rollout tool retired after verified installation on 2026-10-29.
// The IVR is served by yemotIvrAlerts. No operational credentials are accepted here.
export default async function() {
  return Response.json({ error: 'Installation tool retired' }, { status: 410 });
}
