import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';

/**
 * חילוץ פלטת צבעים מתמונת העסק לעיצוב דף נחיתה (עורך דפי הנחיתה של בעל העסק).
 * פעולה ממוקדת במקום קריאת LLM ישירה מהקליינט.
 */
export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);

        // עריכת דף נחיתה היא פעולת בעל עסק מחובר
        const user = await base44.auth.me().catch(() => null);
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { image_url } = await req.json().catch(() => ({}));
        if (!image_url || !/^https?:\/\//i.test(image_url)) {
            return Response.json({ error: 'Missing image_url' }, { status: 400 });
        }

        const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: 'נתח את התמונה וחלץ פלטת צבעים הרמונית לדף נחיתה. החזר 4 צבעי hex: primary (צבע רקע ראשי כהה), secondary (צבע רקע משני בהיר), accent (צבע כפתור/הדגשה), text (צבע טקסט על רקע כהה). ודא שיש ניגודיות טובה.',
            file_urls: [image_url],
            response_json_schema: {
                type: 'object',
                properties: {
                    primary: { type: 'string', description: 'צבע רקע ראשי (כהה) #hex' },
                    secondary: { type: 'string', description: 'צבע רקע משני (בהיר) #hex' },
                    accent: { type: 'string', description: 'צבע כפתור/הדגשה #hex' },
                    text: { type: 'string', description: 'צבע טקסט על רקע כהה #hex' },
                },
            },
        });

        return Response.json(result || {});
    } catch (error) {
        console.error('extractLandingPalette error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}