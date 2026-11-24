import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { kicker, h1, p, button, notice, infoBox } from '../../shared/mchadashEmail.ts';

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
          // גוף בלבד — sendEmailViaResend עוטף אותו במעטפת מ׳חדש
          html: [
            kicker('התראת מערכת'),
            h1('בקשת מחיקת עסק חדשה'),
            p(`בעל העסק <strong>"${business.name}"</strong> ביקש למחוק את העסק מהמערכת.`),
            infoBox([
              ['שם העסק', `${business.name}`],
              ['מייל בעל העסק', `${business.owner_email || user.email}`],
              ['תאריך הבקשה', new Date().toLocaleString('he-IL')],
            ], 'פרטי הבקשה:'),
            notice('העסק סומן כבלתי-פעיל בינתיים. יש לאשר או לדחות את הבקשה מלוח הניהול.', undefined, 'red'),
            button('https://pirsum-hamonim.com/Admin', 'מעבר ללוח הניהול ←'),
          ].join(''),
          from_name: 'מ׳חדש - מערכת'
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