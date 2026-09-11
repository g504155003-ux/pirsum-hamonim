import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';

// שיגור מיילים אוטומטיים שנדחו ביום איסור שליחה — פועל יומית (workflow).
// אם היום עדיין יום איסור — לא נשלח דבר; המיילים הדחויים ימתינו ליום המותר הבא.

export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);

        if (await isSendRestrictedToday(base44)) {
            return Response.json({
                success: true,
                deferred: true,
                sent: 0,
                message: 'יום איסור שליחה — המיילים הדחויים יישלחו ביום המותר הבא'
            });
        }

        const pending = await base44.asServiceRole.entities.PendingAutomaticEmail.filter(
            { status: 'pending' },
            '-deferred_at',
            500
        );

        let sent = 0;
        let failed = 0;

        for (const p of pending || []) {
            try {
                const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: p.to_email,
                    subject: p.subject,
                    html: p.html,
                    from_name: p.from_name || 'פרסום המונים',
                    ...(p.reply_to ? { reply_to: p.reply_to } : {}),
                    ...(p.business_id ? { business_id: p.business_id } : {}),
                    ...(p.business_name ? { business_name: p.business_name } : {}),
                    ...(p.email_type ? { email_type: p.email_type } : {}),
                    ...(p.is_raw_html ? { raw_html: true } : {})
                });

                if (res?.data?.success) {
                    await base44.asServiceRole.entities.PendingAutomaticEmail.update(p.id, {
                        status: 'sent',
                        sent_at: new Date().toISOString()
                    });
                    sent++;
                } else {
                    await base44.asServiceRole.entities.PendingAutomaticEmail.update(p.id, {
                        status: 'failed',
                        error_message: res?.data?.error || 'שליחה נכשלה',
                        sent_at: new Date().toISOString()
                    }).catch(() => {});
                    failed++;
                }
            } catch (e) {
                await base44.asServiceRole.entities.PendingAutomaticEmail.update(p.id, {
                    status: 'failed',
                    error_message: e?.message || 'שליחה נכשלה',
                    sent_at: new Date().toISOString()
                }).catch(() => {});
                failed++;
                console.error('Failed to dispatch pending email:', e);
            }
        }

        return Response.json({
            success: true,
            sent,
            failed,
            pendingCount: (pending || []).length,
            message: `נשלחו ${sent} מיילים דחויים, נכשלו ${failed}`
        });
    } catch (error) {
        console.error('dispatchPendingAutomaticEmails error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
}