import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// מחיקת טיוטות עסק על ידי בעליהן.
// ה-RLS של Business מתיר מחיקה למנהל בלבד, ולכן המחיקה נעשית כאן לאחר אימות:
// נמחקת אך ורק טיוטה (is_draft) שאינה פעילה, שלא שולמה, ושייכת למשתמש המחובר.
//
// { businessId }     — מחיקת טיוטה מסוימת.
// { keepBusinessId } — ניקוי טיוטות כפולות: שאר הטיוטות של הבעלים באותו שם כמו העסק שנשמר.

const normalizeName = (name) => String(name || '').trim().toLowerCase();

const isOwnedBy = (business, user) =>
  business.owner_email === user.email || business.created_by_id === user.id;

const isDeletableDraft = (business) =>
  business.is_draft === true && business.is_active !== true && business.payment_status !== 'paid';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { businessId, keepBusinessId } = await req.json().catch(() => ({}));
    const targetId = businessId || keepBusinessId;
    if (!targetId || typeof targetId !== 'string') {
      return Response.json({ error: 'businessId or keepBusinessId is required' }, { status: 400 });
    }

    const Business = base44.asServiceRole.entities.Business;
    const business = await Business.get(targetId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!business) return Response.json({ error: 'Business not found' }, { status: 404 });
    if (!isOwnedBy(business, user)) return Response.json({ error: 'Forbidden' }, { status: 403 });

    if (businessId) {
      if (!isDeletableDraft(business)) {
        return Response.json({ error: 'Only an inactive draft can be deleted' }, { status: 409 });
      }
      await Business.delete(business.id);
      return Response.json({ success: true, deleted: [business.id] });
    }

    const [byEmail, byCreator] = await Promise.all([
      Business.filter({ is_draft: true, owner_email: user.email }),
      Business.filter({ is_draft: true, created_by_id: user.id })
    ]);
    const drafts = new Map([...byEmail, ...byCreator].map((b) => [b.id, b]));
    const duplicates = [...drafts.values()].filter((b) =>
      b.id !== business.id && isDeletableDraft(b) && normalizeName(b.name) === normalizeName(business.name)
    );
    const deleted = [];
    for (const draft of duplicates) {
      await Business.delete(draft.id);
      deleted.push(draft.id);
    }
    return Response.json({ success: true, deleted });
  } catch (error) {
    console.error('deleteOwnDraft error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
