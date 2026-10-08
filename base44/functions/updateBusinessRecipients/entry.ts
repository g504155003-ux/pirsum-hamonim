import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const MONTHS_TO_BLOCK = 3;

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId, updateData, send_method } = await req.json();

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

        // 🛡️ הגנת שרת — בלוק מיילים כפולים (רק לשליחת Resend/מערכת).
        // אם updateData מכיל recipients_history חדש, נוודא שאף מייל חדש (שלא היה בהיסטוריה הקיימת)
        // לא נמצא ב-3 החודשים האחרונים.
        // ⚠️ הגנה זו אינה חלה על שליחת Gmail פרטי (send_method === 'gmail'): שם הנמען יכול לקבל מיילים
        // חוזרים ללא חסימה, ונקודות הקידום מחושבות בצד הלקוח לפי חלון מתגלגל של 30 יום (נמען נספר פעם אחת לחודש).
        // ⚠️ לא לסמוך על slice לפי אורך! אם הלקוח מקבל light data ללא היסטוריה ושולח רק
        // את הרשומות החדשות, slice ייתן רשימה ריקה והבדיקה תדלג. במקום זה - נשווה כל
        // מייל בעדכון מול אינדקס המיילים שכבר נשלחו ב-3 חודשים האחרונים.
        let safeUpdateData = updateData;
        if (Array.isArray(updateData.recipients_history)) {
            const existingHistory = Array.isArray(business.recipients_history) ? business.recipients_history : [];

            // בנה אינדקס של רשומות קיימות (email|sent_date) — כך נוכל לזהות אילו רשומות
            // ב-updateData הן באמת חדשות (ולא רק שכפול של existingHistory).
            const existingKeys = new Set(
                existingHistory.map(h => `${String(h?.email || '').toLowerCase().trim()}|${h?.sent_date || ''}`)
            );

            // דה-דופליקציה של מיילים חסומים — רק לשליחת Resend (לא ל-Gmail הפרטי)
            if (send_method !== 'gmail') {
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
                    const blockedSet = new Set(uniqueBlocked.map(e => String(e).toLowerCase().trim()));
                    const blockedCount = uniqueBlocked.length;

                    // 🔄 במקום לחסום את כל השמירה — נדלג על המיילים הכפולים ונשמור את השאר.
                    // כך שמירה מצטברת של 10 מיילים לא תאבד 9 מיילים תקינים בגלל אחד כפול.

                    // סנן את המיילים החסומים מ-recipients_history
                    let filteredHistory = updateData.recipients_history.filter(entry => {
                        const e = String(entry?.email || '').toLowerCase().trim();
                        return !blockedSet.has(e);
                    });

                    // התאם את נקודות הקידום — הסר נקודות שמתאימות למיילים החסומים
                    const existingPointsArr = Array.isArray(business.promotion_points) ? business.promotion_points : [];
                    const newPointsCount = Math.max(0, (Array.isArray(updateData.promotion_points) ? updateData.promotion_points.length : 0) - existingPointsArr.length);
                    const pointsToRemove = Math.min(blockedCount, newPointsCount);

                    let adjustedUpdateData = { ...updateData, recipients_history: filteredHistory };

                    if (pointsToRemove > 0 && Array.isArray(updateData.promotion_points)) {
                        adjustedUpdateData.promotion_points = updateData.promotion_points.slice(0, updateData.promotion_points.length - pointsToRemove);
                    }

                    // התאם את total_recipients_sent
                    if (typeof adjustedUpdateData.total_recipients_sent === 'number') {
                        adjustedUpdateData.total_recipients_sent = Math.max(0, adjustedUpdateData.total_recipients_sent - blockedCount);
                    }

                    // התאם את current_month_recipients_count אם נכלל בעדכון
                    if (typeof adjustedUpdateData.current_month_recipients_count === 'number') {
                        adjustedUpdateData.current_month_recipients_count = Math.max(0, adjustedUpdateData.current_month_recipients_count - Math.min(blockedCount, newPointsCount));
                    }

                    safeUpdateData = adjustedUpdateData;

                    // אם כל המיילים בשמירה זו כפולים — החזר אזהרה (לא שגיאה)
                    const remainingNewCount = filteredHistory.filter(entry => {
                        const e = String(entry?.email || '').toLowerCase().trim();
                        const key = `${e}|${entry?.sent_date || ''}`;
                        return !existingKeys.has(key);
                    }).length;

                    if (remainingNewCount <= 0) {
                        return Response.json({
                            success: true,
                            business: business,
                            warning: `כל המיילים בשמירה זו כבר נשלחו ב-${MONTHS_TO_BLOCK} החודשים האחרונים`,
                            skipped_emails: uniqueBlocked
                        });
                    }
                }
            }

            // 🔒 בטיחות נוספת: אם הלקוח שולח recipients_history קצרה מהקיימת בשרת
            // (כי הוא קיבל light data), לא נמחק רשומות. נמזג: existing + רשומות חדשות.
            if (safeUpdateData.recipients_history && Array.isArray(safeUpdateData.recipients_history) && safeUpdateData.recipients_history.length < existingHistory.length) {
                const merged = [...existingHistory];
                for (const entry of safeUpdateData.recipients_history) {
                    const e = String(entry?.email || '').toLowerCase().trim();
                    const key = `${e}|${entry?.sent_date || ''}`;
                    if (!existingKeys.has(key)) {
                        merged.push(entry);
                    }
                }
                safeUpdateData = { ...safeUpdateData, recipients_history: merged };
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