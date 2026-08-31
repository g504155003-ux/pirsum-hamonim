import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const business_id = body.business_id;
    if (!business_id) return Response.json({ error: 'business_id is required' }, { status: 400 });

    // מנהלים לא עוברים דרך זרימה זו — הם מוחקים ישירות
    if (user.role === 'admin') {
      return Response.json({ error: 'מנהל יכול למחוק עסק ישירות' }, { status: 400 });
    }

    // אימות בעלות על העסק
    const businesses = await base44.entities.Business.filter({ id: business_id });
    const business = businesses?.[0];
    if (!business) return Response.json({ error: 'עסק לא נמצא' }, { status: 404 });
    const isOwner = business.owner_email === user.email || business.created_by_id === user.id;
    if (!isOwner) return Response.json({ error: 'אין הרשאה למחוק עסק זה' }, { status: 403 });

    // בדיקת בקשה קיימת במצב pending (קריאה אדמין-בלבד → service role)
    const existing = await base44.asServiceRole.entities.BusinessDeletionRequest.filter({ business_id, status: 'pending' });
    if (existing && existing.length > 0) {
      return Response.json({ success: true, alreadyRequested: true });
    }

    // סימון העסק כבלתי-פעיל (user-scoped; RLS מאפשר לבעלים)
    await base44.entities.Business.update(business_id, { is_active: false });

    // יצירת רשומת בקשת מחיקה (user-scoped → created_by_id = user)
    await base44.entities.BusinessDeletionRequest.create({
      business_id,
      business_name: business.name,
      owner_email: business.owner_email || user.email,
      requested_at: new Date().toISOString(),
      status: 'pending',
      previous_is_active: business.is_active === true
    });

    // שליחת מייל למנהלים (best-effort)
    try {
      const recipients = await base44.asServiceRole.entities.AdminNotificationRecipient.filter({ is_active: true });
      const to = (recipients || []).map(r => r.email).filter(Boolean).join(',');
      if (to) {
        await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
          to,
          subject: `בקשת מחיקת עסק: ${business.name}`,
          html: `
            <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
              <h1 style="color: #dc2626; font-size: 22px; font-weight: 800; margin: 0 0 16px 0;">בקשת מחיקת עסק חדשה</h1>
              <p style="font-size: 16px;">בעל העסק <strong>"${business.name}"</strong> ביקש למחוק את העסק מהמערכת.</p>
              <div style="background: #fef2f2; border-right: 4px solid #dc2626; border-radius: 8px; padding: 14px; margin: 16px 0;">
                <strong>פרטי הבקשה:</strong><br/>
                שם העסק: ${business.name}<br/>
                מייל בעל העסק: ${business.owner_email || user.email}<br/>
                תאריך הבקשה: ${new Date().toLocaleString('he-IL')}
              </div>
              <p style="font-size: 15px;">העסק סומן כבלתי-פעיל בינתיים. יש לאשר או לדחות את הבקשה מלוח הניהול.</p>
              <a href="https://pirsum-hamonim.com/Admin" style="display: inline-block; background: #0d9488; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; margin-top: 12px;">מעבר ללוח הניהול ←</a>
            </div>
          `,
          from_name: 'פרסום המונים - מערכת'
        });
      }
    } catch (e) {
      console.error('Failed to notify admins:', e);
    }

    return Response.json({ success: true, alreadyRequested: false });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}