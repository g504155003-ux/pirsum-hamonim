import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// תיקון אוטומטי של כתובות מייל בעלי עסקים (owner_email) שנשמרו בצורה שונה
// מהכתובת הרשומה בחשבון המשתמש (למשל אותיות גדולות/קטנות).
// בעיה כזו גורמת לכך שבעל העסק לא רואה את העסק שלו בלוח הבקרה,
// כי ההתאמה מתבצעת בהשוואה מדויקת (case-sensitive).
// פועל יומית דרך workflow.

export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);

        // שליפת כל העסקים וכל המשתמשים הרשומים
        const [businesses, users] = await Promise.all([
            base44.asServiceRole.entities.Business.filter({}).catch(() => []),
            base44.asServiceRole.entities.User.list().catch(() => [])
        ]);

        // מפה: כתובת באותיות קטנות -> הכתובת הקנונית כפי שרשומה בחשבון המשתמש
        const canonicalByEmail = new Map();
        for (const u of users || []) {
            const email = (u.email || '').trim();
            if (email) canonicalByEmail.set(email.toLowerCase(), email);
        }

        const fixed = [];
        for (const business of businesses || []) {
            const ownerEmail = (business.owner_email || '').trim();
            if (!ownerEmail) continue;

            const canonical = canonicalByEmail.get(ownerEmail.toLowerCase());
            if (canonical && canonical !== ownerEmail) {
                await base44.asServiceRole.entities.Business.update(business.id, {
                    owner_email: canonical
                });
                fixed.push({
                    business_id: business.id,
                    business_name: business.name,
                    from: ownerEmail,
                    to: canonical
                });
            }
        }

        if (fixed.length > 0) {
            console.log(`[normalizeOwnerEmails] fixed ${fixed.length} businesses:`, JSON.stringify(fixed));
        }

        return Response.json({
            success: true,
            checked: (businesses || []).length,
            fixed_count: fixed.length,
            fixed
        });
    } catch (error) {
        console.error('[normalizeOwnerEmails] error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}