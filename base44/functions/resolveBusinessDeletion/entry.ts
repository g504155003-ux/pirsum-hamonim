import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const { request_id, action, rejection_reason } = body;
    if (!request_id || !['approve', 'reject'].includes(action)) {
      return Response.json({ error: 'invalid params' }, { status: 400 });
    }

    const requests = await base44.asServiceRole.entities.BusinessDeletionRequest.filter({ id: request_id });
    const delReq = requests?.[0];
    if (!delReq) return Response.json({ error: 'בקשה לא נמצאה' }, { status: 404 });
    if (delReq.status !== 'pending') return Response.json({ error: 'הבקשה כבר טופלה' }, { status: 400 });

    const now = new Date().toISOString();

    if (action === 'approve') {
      // מחיקת העסק
      try {
        await base44.asServiceRole.entities.Business.delete(delReq.business_id);
      } catch (e) {
        // ייתכן שהעסק כבר נמחק — נמשיך לעדכן את הבקשה
        console.error('Failed to delete business:', e);
      }
      await base44.asServiceRole.entities.BusinessDeletionRequest.update(request_id, {
        status: 'approved',
        resolved_at: now,
        resolved_by_id: user.id
      });
      // מייל לבעל העסק
      try {
        if (delReq.owner_email) {
          await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
            to: delReq.owner_email,
            subject: `העסק "${delReq.business_name}" נמחק מהמערכת`,
            html: `
              <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <h1 style="color: #1e293b; font-size: 22px; font-weight: 800; margin: 0 0 16px 0;">שלום,</h1>
                <p style="font-size: 16px;">בקשתך למחוק את העסק <strong>"${delReq.business_name}"</strong> אושרה, והעסק נמחק בהצלחה מהמערכת.</p>
                <p style="font-size: 15px; color: #64748b;">תודה שפנית אלינו.</p>
              </div>
            `,
            from_name: 'פרסום המונים'
          });
        }
      } catch (e) {
        console.error('Failed to notify owner (approve):', e);
      }
      return Response.json({ success: true, action: 'approved' });
    } else {
      // דחייה — שחזור מצב פעילות
      const restore = delReq.previous_is_active === true;
      try {
        await base44.asServiceRole.entities.Business.update(delReq.business_id, { is_active: restore });
      } catch (e) {
        console.error('Failed to restore business active state:', e);
      }
      await base44.asServiceRole.entities.BusinessDeletionRequest.update(request_id, {
        status: 'rejected',
        resolved_at: now,
        resolved_by_id: user.id,
        rejection_reason: rejection_reason || null
      });
      try {
        if (delReq.owner_email) {
          await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
            to: delReq.owner_email,
            subject: `בקשת מחיקת העסק "${delReq.business_name}" נדחתה`,
            html: `
              <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <h1 style="color: #1e293b; font-size: 22px; font-weight: 800; margin: 0 0 16px 0;">שלום,</h1>
                <p style="font-size: 16px;">בקשתך למחוק את העסק <strong>"${delReq.business_name}"</strong> נדחתה על ידי מנהל המערכת.</p>
                ${rejection_reason ? `<div style="background: #f8fafc; border-right: 4px solid #64748b; border-radius: 8px; padding: 14px; margin: 16px 0;"><strong>סיבה:</strong> ${rejection_reason}</div>` : ''}
                <p style="font-size: 15px;">העסק הוחזר לפעילות. לכל שאלה ניתן לפנות למנהל המערכת.</p>
              </div>
            `,
            from_name: 'פרסום המונים'
          });
        }
      } catch (e) {
        console.error('Failed to notify owner (reject):', e);
      }
      return Response.json({ success: true, action: 'rejected' });
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}