import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { isBotUserAgent } from '../../shared/botDetection.ts';
import { countryFromHeaders } from '../../shared/geoCountry.ts';

// רישום צפייה בעמוד בכל מעבר עמוד. בוטים וסורקים נרשמים עם is_bot=true
// כדי שיוצגו בנפרד ולא ייספרו כמבקרים אמיתיים.

const MOBILE_UA = /mobile|android|iphone|ipod|windows phone|opera mini|iemobile|blackberry/i;
const TABLET_UA = /ipad|tablet|kindle|silk|playbook/i;

function deviceType(ua, isBot) {
  if (isBot) return 'bot';
  if (TABLET_UA.test(ua) || /android(?!.*mobile)/i.test(ua)) return 'tablet';
  if (MOBILE_UA.test(ua)) return 'mobile';
  if (!ua) return 'unknown';
  return 'desktop';
}

function countryFromTimezone(tz) {
  if (typeof tz !== 'string') return null;
  return /^Asia\/(Jerusalem|Tel_Aviv|Hebron|Gaza)$/.test(tz) ? 'IL' : null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const { path, visitorKey, sessionKey, referrer, timezone } = await req.json().catch(() => ({}));

    if (typeof path !== 'string' || !path.startsWith('/') || path.length > 300) {
      return Response.json({ ok: false }, { status: 400 });
    }
    if (!/^[a-f0-9-]{36}$/i.test(visitorKey || '')) {
      return Response.json({ ok: false }, { status: 400 });
    }

    const ua = req.headers.get('user-agent') || null;
    const isBot = isBotUserAgent(ua);
    const country = isBot ? null : (countryFromHeaders(req) || countryFromTimezone(timezone));

    await base44.asServiceRole.entities.SitePageView.create({
      path: path.slice(0, 300),
      visitor_key: visitorKey,
      session_key: typeof sessionKey === 'string' ? sessionKey.slice(0, 64) : null,
      referrer: typeof referrer === 'string' ? referrer.slice(0, 300) : null,
      user_agent: ua ? ua.slice(0, 300) : null,
      is_bot: isBot,
      device_type: deviceType(ua || '', isBot),
      country,
      occurred_at: new Date().toISOString(),
    });

    return Response.json({ ok: true, is_bot: isBot });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}