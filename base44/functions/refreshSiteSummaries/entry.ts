import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { isAdminOrService } from '../../shared/authGuards.ts';

// רענון תקופתי של סיכומי אתרי עסקים: סורק מחדש עסקים שלא נסרקו 30 ימים (או שהסריקה האחרונה נכשלה לפני 7 ימים).
// רץ יומית בכמות קטנה (batch) כדי לא לחרוג מזמן/עלויות; כל עסק מתרענן אחת ל~30 יום.
const REFRESH_DAYS = 30;
const RETRY_FAILED_DAYS = 7;
const DEFAULT_BATCH = 10;

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        if (!(await isAdminOrService(base44))) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        const payload = await req.json().catch(() => ({}));
        const batch = Math.min(Math.max(Number(payload?.batch) || DEFAULT_BATCH, 1), 25);

        const [businesses, indices] = await Promise.all([
            base44.asServiceRole.entities.Business.filter({ is_active: true }, undefined, 1000),
            base44.asServiceRole.entities.BusinessSearchIndex.filter({}, undefined, 2000),
        ]);
        const idxByBiz = new Map((indices || []).map((i: any) => [i.business_id, i]));
        const now = Date.now();
        const day = 24 * 3600 * 1000;

        const due = (businesses || [])
            .filter((b: any) => String(b.website_url || '').trim())
            .map((b: any) => {
                const idx: any = idxByBiz.get(b.id);
                const scannedAt = idx?.site_scanned_at ? new Date(idx.site_scanned_at).getTime() : 0;
                const age = now - scannedAt;
                const limit = idx?.site_scan_status === 'ok' ? REFRESH_DAYS * day : RETRY_FAILED_DAYS * day;
                const urlChanged = idx && idx.site_scan_url !== String(b.website_url).trim();
                return { b, scannedAt, overdue: !idx || !scannedAt || urlChanged || age >= limit };
            })
            .filter((x: any) => x.overdue)
            .sort((a: any, b: any) => a.scannedAt - b.scannedAt)   // הישנים ביותר קודם
            .slice(0, batch);

        const results: any[] = [];
        for (const { b } of due) {
            try {
                const res = await base44.asServiceRole.functions.invoke('indexBusinessContent', { business_id: b.id, force: true });
                results.push({ id: b.id, name: b.name, status: res?.data?.site_scan_status || 'done' });
            } catch (err) {
                results.push({ id: b.id, name: b.name, error: (err as Error).message });
            }
        }

        return Response.json({ processed: results.length, remaining_due: Math.max(0, due.length - results.length), results });
    } catch (error) {
        console.error('refreshSiteSummaries error:', error);
        return Response.json({ error: (error as Error).message }, { status: 500 });
    }
});
