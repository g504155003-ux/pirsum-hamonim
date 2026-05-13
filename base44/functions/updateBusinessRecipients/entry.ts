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
        // נוודא שאף מייל חדש (שלא היה בהיסטוריה הקיימת) לא נמצא ב-3 החודשים האחרונים.
        // ⚠️ לא לסמוך על slice לפי אורך! אם הלקוח מקבל light data ללא היסטוריה ושולח רק
        // את הרשומות החדשות, slice ייתן רשימה ריקה והבדיקה תדלג. במקום זה - נשווה כל
        // מייל בעדכון מול אינדקס המיילים שכבר נשלחו ב-3 חודשים האחרונים.
        let safeUpdateData = updateData;
        if (Array.isArray(updateData.recipients_history)) {
            const existingHistory = Array.isArray(business.recipients_history) ? business.recipients_history : [];

            const cutoff = new Date();
            cutoff.setMonth(cutoff.getMonth() - MONTHS_TO_BLOCK);

            // אינדקס מיילים שכבר נשלחו ב-3 חודשים האחרונים
            const recentEmailsSet = new Set();
            for (const h of existingHistory) {
                if (!h?.email || !h?.sent_date) continue;
                const sentAt = new Date(h.sent_date);
                if (sentAt > cutoff) {
                    recentEmailsSet.add(String(h.email).toLowerCase().trim());
                }
            }

            // בנה אינדקס של רשומות קיימות (email|sent_date) — כך נוכל לזהות אילו רשומות
            // ב-updateData הן באמת חדשות (ולא רק שכפול של existingHistory).
            const existingKeys = new Set(
                existingHistory.map(h => `${String(h?.email || '').toLowerCase().trim()}|${h?.sent_date || ''}`)
            );

            const blocked = [];
            for (const entry of updateData.recipients_history) {
                const e = String(entry?.email || '').toLowerCase().trim();
                if (!e) continue;
                const key = `${e}|${entry?.sent_date || ''}`;
                // רק רשומות חדשות (לא קיימות) — בודקים האם המייל שלהן כבר חסום
                if (!existingKeys.has(key) && recentEmailsSet.has(e)) {
                    blocked.push(entry.email);
                }
            }

            if (blocked.length > 0) {
                const uniqueBlocked = Array.from(new Set(blocked));
                return Response.json({
                    error: 'blocked_duplicate_emails',
                    message: `המיילים הבאים כבר קיבלו פרסום ב-${MONTHS_TO_BLOCK} החודשים האחרונים ולא ניתן לשלוח אליהם שוב: ${uniqueBlocked.join(', ')}`,
                    blocked_emails: uniqueBlocked
                }, { status: 409 });
            }

            // 🔒 בטיחות נוספת: אם הלקוח שולח recipients_history קצרה מהקיימת בשרת
            // (כי הוא קיבל light data), לא נמחק רשומות. נמזג: existing + רשומות חדשות.
            if (updateData.recipients_history.length < existingHistory.length) {
                const merged = [...existingHistory];
                for (const entry of updateData.recipients_history) {
                    const e = String(entry?.email || '').toLowerCase().trim();
                    const key = `${e}|${entry?.sent_date || ''}`;
                    if (!existingKeys.has(key)) {
                        merged.push(entry);
                    }
                }
                safeUpdateData = { ...updateData, recipients_history: merged };
            }
        }

        // Update the business with service role privileges
        const updatedBusiness = await base44.asServiceRole.entities.Business.update(businessId, safeUpdateData);

        return Response.json({ 
            success: true, 
            business: updatedBusiness 
        });

    } catch (error) {
        console.error('Error updating business recipients:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});