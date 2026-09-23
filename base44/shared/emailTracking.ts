// מודול משותף למעקב פתיחות מיילים באמצעות פיקסל תחקור.
// משמש את פונקציות השליחה sendDesignerEmail / sendEmailViaResend / sendEmailViaGmail.

const APP_BASE_URL = 'https://pirsum-hamonim.com';
const PIXEL_ENDPOINT = `${APP_BASE_URL}/api/functions/trackEmailOpen`;
const CLICK_ENDPOINT = `${APP_BASE_URL}/api/functions/trackEmailClick`;

function genToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** מחזיר את תג ה-HTML של הפיקסל עבור טוקן נתון. */
export function pixelHtmlForToken(token: string): string {
  const url = `${PIXEL_ENDPOINT}?t=${encodeURIComponent(token)}`;
  return `<img src="${url}" alt="" width="1" height="1" border="0" style="display:none;width:1px;height:1px;border:0;margin:0;padding:0;" />`;
}

/** מזריק את הפיקסל לתוך ה-HTML לפני </body> (או בסוף אם אין). */
export function injectPixel(html: string, pixelHtml: string): string {
  const inner = html || '';
  if (/<\/body>/i.test(inner)) {
    return inner.replace(/<\/body>/i, `${pixelHtml}</body>`);
  }
  return inner + pixelHtml;
}

/**
 * יוצר רשומת EmailOpen עם טוקן ייחודי (source_id = null בינתיים).
 * מחזיר את הטוקן שנוצר.
 */
export async function createOpenToken(
  base44: any,
  sourceType: string,
  recipientEmail: string,
  ownerEmail: string,
  businessId: string | null,
): Promise<string> {
  const token = genToken();
  await base44.asServiceRole.entities.EmailOpen.create({
    token,
    source_type: sourceType,
    source_id: null,
    recipient_email: recipientEmail,
    owner_email: ownerEmail,
    business_id: businessId || null,
    open_count: 0,
    first_opened_at: null,
    last_opened_at: null,
  });
  return token;
}

/** מקשר רשומת פתיחה (לפי טוקן) למזהה רשומת המקור לאחר יצירתה. */
export async function linkSourceId(base44: any, token: string, sourceId: string): Promise<void> {
  try {
    const existing = await base44.asServiceRole.entities.EmailOpen.filter({ token });
    if (existing.length > 0) {
      await base44.asServiceRole.entities.EmailOpen.update(existing[0].id, { source_id: sourceId });
    }
  } catch (e) {
    console.error('linkSourceId failed:', e);
  }
}

/** עוטף קישורי http(s) ב-HTML כדי שיעברו דרך נקודת מעקב הקליקים (trackEmailClick) שתספור את הלחיצות ותפנה ליעד. */
export function wrapLinksForTracking(html: string, token: string): string {
  if (!html || !token) return html || '';
  const wrap = (url: string): string | null => {
    if (!/^https?:\/\//i.test(url)) return null;            // רק קישורי http/https
    if (url.includes('trackEmailClick') || url.includes('trackEmailOpen')) return null; // אל תעטוף פעמיים
    if (url.includes('/unsubscribe')) return null;          // אל תעטוף את הסרת ההרשמה
    return `${CLICK_ENDPOINT}?t=${encodeURIComponent(token)}&url=${encodeURIComponent(url)}`;
  };
  let out = html.replace(/href\s*=\s*"([^"]+)"/gi, (m, url) => {
    const w = wrap(url);
    return w ? `href="${w}"` : m;
  });
  out = out.replace(/href\s*=\s*'([^']+)'/gi, (m, url) => {
    const w = wrap(url);
    return w ? `href="${w}"` : m;
  });
  return out;
}

/**
 * יצירת טוקנים למעקב פתיחות עבור שליחה קבוצתית (ניוזלטר) —
 * רשומת EmailOpen אחת לכל נמען, בבת אחת (bulkCreate, בחלוקה לקבוצות של 500).
 * מחזיר מיפוי כתובת מייל (lowercase) → טוקן.
 */
export async function createOpenTokensBulk(
  base44: any,
  sourceType: string,
  recipientEmails: string[],
  ownerEmail: string,
  businessId: string | null,
): Promise<Record<string, string>> {
  const emailToToken: Record<string, string> = {};
  const records: any[] = [];
  for (const rawEmail of recipientEmails) {
    const email = String(rawEmail || '').trim().toLowerCase();
    if (!email) continue;
    const token = genToken();
    emailToToken[email] = token;
    records.push({
      token,
      source_type: sourceType,
      source_id: null,
      recipient_email: email,
      owner_email: ownerEmail,
      business_id: businessId || null,
      open_count: 0,
      first_opened_at: null,
      last_opened_at: null,
    });
  }
  for (let i = 0; i < records.length; i += 500) {
    await base44.asServiceRole.entities.EmailOpen.bulkCreate(records.slice(i, i + 500));
  }
  return emailToToken;
}