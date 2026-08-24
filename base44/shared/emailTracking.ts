// מודול משותף למעקב פתיחות מיילים באמצעות פיקסל תחקור.
// משמש את פונקציות השליחה sendDesignerEmail / sendEmailViaResend / sendEmailViaGmail.

const APP_BASE_URL = 'https://pirsum-hamonim.com';
const PIXEL_ENDPOINT = `${APP_BASE_URL}/api/functions/trackEmailOpen`;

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