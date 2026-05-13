import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const MONTHS_TO_BLOCK = 3;

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId, updateData } = await req.json();

        if (!businessId || !updateData) {
            return Response.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // Fetch the business to verify ownership
        const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        
        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const business = businesses[0];

        // Verify ownership through owner_email
        if (business.owner_email !== user.email && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: You do not own this business' }, { status: 403 });
        }

        // 🛡️ הגנת שרת — בלוק מיילים כפולים: אם updateData מכיל recipients_history חדש,
        // נוודא שאף מייל שמתווסף לא נמצא בהיסטוריה הקיימת ב-3 החודשים האחרונים.
        // זה מונע שליחה כפולה גם אם הצד-לקוח עוקף את הבדיקה (UI ישן, race condition, וכו').
        if (Array.isArray(updateData.recipients_history)) {
            const existingHistory = Array.isArray(business.recipients_history) ? business.recipients_history : [];
            const existingCount = existingHistory.length;
            const newEntries = updateData.recipients_history.slice(existingCount);

            if (newEntries.length > 0) {
                const cutoff = new Date();
                cutoff.setMonth(cutoff.getMonth() - MONTHS_TO_BLOCK);

                // אינדקס מהיר של מיילים שכבר נשלחו ב-3 חודשים האחרונים
                const recentEmails = new Set();
                for (const h of existingHistory) {
                    if (!h?.email || !h?.sent_date) continue;
                    const sentAt = new Date(h.sent_date);
                    if (sentAt > cutoff) {
                        recentEmails.add(String(h.email).toLowerCase().trim());
                    }
                }

                const blocked = [];
                for (const entry of newEntries) {
                    const e = String(entry?.email || '').toLowerCase().trim();
                    if (!e) continue;
                    if (recentEmails.has(e)) {
                        blocked.push(entry.email);
                    }
                }

                if (blocked.length > 0) {
                    return Response.json({
                        error: 'blocked_duplicate_emails',
                        message: `המיילים הבאים כבר קיבלו פרסום ב-${MONTHS_TO_BLOCK} החודשים האחרונים ולא ניתן לשלוח אליהם שוב: ${blocked.join(', ')}`,
                        blocked_emails: blocked
                    }, { status: 409 });
                }
            }
        }

        // Update the business with service role privileges
        const updatedBusiness = await base44.asServiceRole.entities.Business.update(businessId, updateData);

        return Response.json({ 
            success: true, 
            business: updatedBusiness 
        });

    } catch (error) {
        console.error('Error updating business recipients:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});