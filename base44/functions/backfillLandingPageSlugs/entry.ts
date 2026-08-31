import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// מאכלס slug עבור כל דפי הנחיתה הקיימים שעדיין אין להם slug (או שה-slug לא תואם את השם הנוכחי).
// פורמט slug: <שם-מנוקה>-<מזהה-מלא>
// מיועד להפעלה ידנית על ידי מנהל.

function createLandingPageSlug(pageName, landingPageId) {
    if (!landingPageId) return '';
    const baseName = (pageName || 'דף נחיתה').trim() || 'דף נחיתה';
    const cleanName = baseName.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
    return `${cleanName}-${landingPageId}`;
}

export default async function(req) {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        let page = 0;
        const pageSize = 500;
        let updated = 0;
        let scanned = 0;
        let hasMore = true;

        while (hasMore) {
            const batch = await base44.asServiceRole.entities.LandingPage.list('-created_date', pageSize, page * pageSize);
            if (!batch || batch.length === 0) break;

            for (const lp of batch) {
                scanned++;
                const desired = createLandingPageSlug(lp.name, lp.id);
                if (lp.slug !== desired) {
                    try {
                        await base44.asServiceRole.entities.LandingPage.update(lp.id, { slug: desired });
                        updated++;
                    } catch (e) {
                        console.error(`Failed to update landing page ${lp.id}: ${e.message}`);
                    }
                }
            }

            hasMore = batch.length === pageSize;
            page++;
        }

        return Response.json({
            success: true,
            scanned,
            updated,
        });
    } catch (error) {
        console.error('backfillLandingPageSlugs error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}