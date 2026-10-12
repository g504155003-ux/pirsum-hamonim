import { base44 } from '@/api/base44Client';

const isMobile = () =>
  /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

/**
 * עוטף את כתובת החיבור בבורר החשבונות של Google (accountchooser).
 *
 * כתובת החיבור ש-Base44 מחזיר היא מתווך מטעמו (base44.app/api/external-auth/connect/…),
 * והוא בונה בעצמו את כתובת ה-OAuth של Google — לכן הוספת prompt=select_account ל-URL שלו
 * לא מגיעה ל-Google. במקום זאת אנחנו מפנים קודם ל-accountchooser של Google עם continue=כתובת-החיבור.
 * Google מציג את בורר החשבונות (או ממשיך אוטומטית אם חשבון אחד), ואז מפנה לכתובת החיבור
 * כשהחשבון הנבחר הוא ה-session הפעיל. כך נמנע לחלוטין מסך "לצאת מכל החשבונות האחרים?"
 * שמופיע ב-iPhone כשמחוברים למספר חשבונות Google.
 */
function wrapWithAccountChooser(url) {
  if (!url) return url;
  return `https://accounts.google.com/accountchooser?continue=${encodeURIComponent(url)}&hl=he`;
}

export { isMobile as isMobileConnect };

/**
 * פותח את זרימת ה-OAuth לחיבור connector מסוג app-user.
 * במובייל: הפניה מלאה בכרטיסייה (יציב יותר ב-iOS מחלון קופץ).
 * בדסקטופ: חלון קופץ, ובסגירתו קורא ל-onDone.
 */
export async function openAppUserConnect(connectorId, { onDone } = {}) {
  const url = await base44.connectors.connectAppUser(connectorId);
  const connectUrl = wrapWithAccountChooser(url);

  if (isMobile()) {
    window.location.href = connectUrl;
    return;
  }

  const popup = window.open(connectUrl, '_blank', 'width=600,height=700,scrollbars=yes');
  if (!popup) {
    // חוסם חלונות קופצים — נסיון גיבוי בהפניה מלאה
    window.location.href = connectUrl;
    return;
  }
  const timer = setInterval(() => {
    if (!popup || popup.closed) {
      clearInterval(timer);
      if (onDone) onDone();
    }
  }, 500);
}