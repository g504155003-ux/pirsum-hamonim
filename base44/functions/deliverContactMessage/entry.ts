import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { asList, confirmToSender, deliverToOwner, resolveOwnerEmail } from '../../shared/contactMessages.ts';

/** מנהל בלבד: אישור ושליחה של הודעה שממתינה, או שליחה חוזרת של הודעה שלא נמסרה. */
export default async function (req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me().catch(() => null);
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
        if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

        const { id } = await req.json().catch(() => ({}));
        if (!id) return Response.json({ error: 'id is required' }, { status: 400 });

        const record = asList(await base44.asServiceRole.entities.ContactMessage.filter({ id: String(id) }))[0];
        if (!record) return Response.json({ error: 'Message not found' }, { status: 404 });

        const business = asList(await base44.asServiceRole.entities.Business.filter({ id: record.business_id }))[0];
        // הכתובת נלקחת מכרטיס העסק העדכני, לא מהעותק שנשמר בהודעה
        const ownerEmail = business ? await resolveOwnerEmail(base44, business) : '';

        const wasDelivered = record.status === 'approved';
        const result = await deliverToOwner(base44, record, ownerEmail, {
            admin_seen_at: record.admin_seen_at || new Date().toISOString(),
            admin_seen_by: record.admin_seen_by || user.full_name || user.email,
        });
        if (result.delivered && !wasDelivered) await confirmToSender(base44, record);

        return Response.json({
            success: result.delivered,
            hold_reason: result.holdReason,
            error: result.error || null,
            owner_email: ownerEmail || null,
        });
    } catch (error) {
        console.error('deliverContactMessage error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}
