import { base44 } from '@/api/base44Client';

const isMobile = () =>
  /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

export { isMobile as isMobileConnect };

/**
 * פותח את זרימת ה-OAuth לחיבור connector מסוג app-user.
 * במובייל: הפניה מלאה בכרטיסייה (יציב יותר ב-iOS מחלון קופץ).
 * בדסקטופ: חלון קופץ, ובסגירתו קורא ל-onDone.
 */
export async function openAppUserConnect(connectorId, { onDone } = {}) {
  const connectUrl = await base44.connectors.connectAppUser(connectorId);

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