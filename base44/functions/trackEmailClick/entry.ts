import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// נקודת מעקב הקליקים: סופרת לחיצה ברשומת ה-EmailOpen (לפי טוקן) ואז מפנה (302) ליעד האמיתי.
// קליקים לא מקוננים במטמון של פרוקסי התמונות של Gmail, ולכן כל לחיצה נספרת במדויק.

const HOME = 'https://pirsum-hamonim.com';

// רשימת הדומיינים המותרים להפניה — מונעת Open Redirect לאתרים חיצוניים דרך הדומיין המהימן של האפליקציה
const ALLOWED_REDIRECT_HOSTS = ['pirsum-hamonim.com', 'www.pirsum-hamonim.com', '49282e0d.base44.app'];

Deno.serve(async (req) => {
  let destination = HOME;
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('t');
    const target = url.searchParams.get('url');
    if (target) {
      if (/^\/(?!\/)/.test(target)) {
        // נתיב יחסי בתוך האתר — מותר תמיד
        destination = new URL(target, HOME).toString();
      } else if (/^https?:\/\//i.test(target)) {
        // URL מוחלט — רק אם המארח ברשימת הדומיינים המותרים
        try {
          const parsed = new URL(target);
          if (ALLOWED_REDIRECT_HOSTS.includes(parsed.hostname)) {
            destination = parsed.toString();
          }
        } catch (e) { /* יעד לא תקין — נשאר בברירת המחדל */ }
      }
    }
    if (token) {
      const base44 = createClientFromRequest(req);
      const existing = await base44.asServiceRole.entities.EmailOpen.filter({ token });
      if (existing.length > 0) {
        const rec = existing[0];
        const now = new Date().toISOString();
        await base44.asServiceRole.entities.EmailOpen.update(rec.id, {
          click_count: (rec.click_count || 0) + 1,
          last_clicked_at: now,
        });
      }
    }
  } catch (e) {
    console.error('trackEmailClick error:', e);
  }
  // החזרת הפניה 302 ליעד — גם אם הטוקן לא נמצא, כדי שהקליק של המשתמש לא ייחסם.
  return new Response(null, {
    status: 302,
    headers: {
      Location: destination,
      // מונע מטמון של ההפניה אצל פרוקסי/דפדפן
      'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
    },
  });
});