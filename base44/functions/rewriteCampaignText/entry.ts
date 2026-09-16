import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { isAdminOrService } from '../../shared/authGuards.ts';

/**
 * שכתוב AI של גוף קמפיין מיילים (מנהל). פעולה ממוקדת במקום קריאת LLM ישירה מהקליינט.
 */
export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);

        if (!(await isAdminOrService(base44))) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { text } = await req.json().catch(() => ({}));
        if (!text || !String(text).trim()) {
            return Response.json({ error: 'Missing text' }, { status: 400 });
        }

        const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: `אתה כותב תוכן שיווקי מקצועי למגזר החרדי. ערוך ושפר את הטקסט הבא שנועד להישלח כמייל לבעלי עסקים.
הפוך אותו למקצועי, מזמין וברור. הוסף אימוג'י מתאים בתחילת כל קטע או כותרת (לפני המילים, לא בסוף הקטע), ולא יותר מדי.
עצב את הטקסט עם כותרות (h2/h3), הדגשות (strong) ופסקאות נפרדות ב-HTML.
החזר רק את תוכן ה-HTML הפנימי (ללא תגיות html/body/head/style).
שמור על שדות דינמיים בפורמט [[שם_שדה]] בדיוק כפי שהם מופיעים במקור.
טקסט מקורי: ${text}`
        });

        return Response.json({ text: typeof result === 'string' ? result : '' });
    } catch (error) {
        console.error('rewriteCampaignText error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}