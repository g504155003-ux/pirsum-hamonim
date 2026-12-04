import { sendEmailViaResend } from '@/functions/sendEmailViaResend';

const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// email to the site admin after a business owner approved a recommendation
export async function notifyAdminOwnerApproved(recommendation) {
    // שלח מייל למנהל — כישלון כאן לא יחזיר את האישור
    try {
        await sendEmailViaResend({
            to: 'info@pirsum-hamonim.com',
            subject: `המלצה על "${recommendation.business_name}" אושרה על ידי בעל העסק - ממתינה לאישורך`,
            html: `
                <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                    <h2 style="color: #8b5cf6;">המלצה ממתינה לאישור סופי שלך</h2>
                    <p>בעל העסק <strong>"${escapeHtml(recommendation.business_name)}"</strong> אישר את ההמלצה הבאה:</p>
                    
                    <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                        <div style="margin-bottom: 10px;">
                            <strong>ממליץ:</strong> ${escapeHtml(recommendation.display_name)}
                        </div>
                        <div style="margin-bottom: 10px;">
                            <strong>דירוג:</strong> ${'⭐'.repeat(recommendation.rating)}
                        </div>
                        <div>
                            <strong>תוכן ההמלצה:</strong>
                            <p style="margin-top: 8px; color: #1f2937;">${escapeHtml(recommendation.comment)}</p>
                        </div>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${window.location.origin}/Admin" style="background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                            אשר את ההמלצה בעמוד הניהול
                        </a>
                    </div>
                </div>
            `,
            from_name: 'מערכת פרסום המונים'
        });
    } catch (emailError) {
        console.error('Failed to send notification email (approval still saved):', emailError);
    }
}
