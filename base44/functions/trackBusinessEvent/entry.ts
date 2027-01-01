import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { isBotUserAgent } from '../../shared/botDetection.ts';
import { countryFromTimezone } from '../../shared/geoCountry.ts';
import { trackMarketingEvent } from '../../shared/marketingEvents.ts';

const ALLOWED_EVENTS = new Set(['phone_revealed', 'phone_call', 'whatsapp_click', 'website_click']);
const ALLOWED_SOURCES = new Set(['business_page', 'business_card', 'landing_page']);

export default async function (req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const { businessId, eventType, source, timezone } = body || {};

        if (!businessId || typeof businessId !== 'string' || !ALLOWED_EVENTS.has(eventType)) {
            return Response.json({ error: 'Invalid event' }, { status: 400 });
        }

        const userAgent = req.headers.get('user-agent') || null;
        if (isBotUserAgent(userAgent)) {
            return Response.json({ counted: false, reason: 'bot' });
        }

        // לחיצות של מנהל מחובר אינן נספרות
        try {
            const me = await base44.auth.me();
            if (me?.role === 'admin') return Response.json({ counted: false, reason: 'admin' });
        } catch (_) {
            // לא מחובר — ממשיכים כרגיל
        }

        const country = countryFromTimezone(timezone);

        await base44.asServiceRole.entities.BusinessAnalyticsEvent.create({
            business_id: businessId,
            event_type: eventType,
            source: ALLOWED_SOURCES.has(source) ? source : 'business_page',
            timestamp: new Date().toISOString(),
            user_agent: userAgent,
            is_bot: false,
            country,
        });

        // מדידת שיווק: ניסיון חיוג (לא חשיפת מספר) — פעם אחת לכל אירוע חיוג שנספר
        if (eventType === 'phone_call') {
            trackMarketingEvent(base44, 'business_call_tapped', {
                business_id: businessId,
                source: ALLOWED_SOURCES.has(source) ? source : 'business_page',
            });
        }

        return Response.json({ counted: true });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}