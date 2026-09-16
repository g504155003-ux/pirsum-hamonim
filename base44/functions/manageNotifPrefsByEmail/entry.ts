import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { verifyNotifPrefsToken } from '../../shared/notifPrefsToken.ts';

/**
 * ניהול העדפות התראות לפי כתובת מייל — ללא צורך בהתחברות.
 * משמש את עמוד "התראות מערכת" שאליו מגיעים בעלי עסקים מקישור ההסרה במייל.
 *
 * - ללא prefs: מחזיר האם המייל שייך לבעל עסק ואת ההעדפות הנוכחיות.
 * - עם prefs: מעדכן את כל העסקים של אותו בעל מייל (לאחידות) ומחזיר את העדכני.
 */
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const { email, prefs, token } = body;

        if (!email) {
            return Response.json({ error: 'Missing email' }, { status: 400 });
        }

        const businesses = await base44.asServiceRole.entities.Business.filter({ owner_email: email });
        if (!businesses || businesses.length === 0) {
            return Response.json({ isOwner: false });
        }

        const business = businesses[0];

        // אם התקבלו העדפות לעדכון — עדכן את כל העסקים של אותו בעל מייל
        if (prefs && typeof prefs === 'object') {
            // אבטחה: עדכון העדפות מותר רק לבעל המייל עצמו — בהתחברות לאתר,
            // או עם טוקן חתום מהקישור שבמייל (מונע שינוי העדפות של אחרים על ידי מי שמכיר רק את הכתובת).
            const caller = await base44.auth.me().catch(() => null);
            const isAuthedOwner = caller && (
                String(caller.email || '').toLowerCase() === String(email).toLowerCase() || caller.role === 'admin'
            );
            const tokenValid = await verifyNotifPrefsToken(token, email);
            if (!isAuthedOwner && !tokenValid) {
                return Response.json({ error: 'דרוש אימות בעלות על המייל: יש להתחבר לאתר, או להשתמש בקישור העדכון שבמייל שנשלח אליך' }, { status: 403 });
            }
        }

        if (prefs && typeof prefs === 'object') {
            const update = {
                accept_contact_from_website: prefs.accept_contact_from_website ?? false,
                notif_master_enabled: prefs.notif_master_enabled ?? true,
                notif_recommendation_pending: prefs.notif_recommendation_pending ?? true,
                notif_business_management: prefs.notif_business_management ?? true,
                notif_promotion_reminders: prefs.notif_promotion_reminders ?? true
            };
            for (const b of businesses) {
                await base44.asServiceRole.entities.Business.update(b.id, update);
            }
            return Response.json({ isOwner: true, updated: true, businessName: business.name, prefs: update });
        }

        return Response.json({
            isOwner: true,
            businessName: business.name,
            businessCount: businesses.length,
            prefs: {
                accept_contact_from_website: business.accept_contact_from_website ?? false,
                notif_master_enabled: business.notif_master_enabled ?? true,
                notif_recommendation_pending: business.notif_recommendation_pending ?? true,
                notif_business_management: business.notif_business_management ?? true,
                notif_promotion_reminders: business.notif_promotion_reminders ?? true
            }
        });
    } catch (error) {
        console.error('manageNotifPrefsByEmail error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});