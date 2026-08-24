import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// תמונת PNG שקופה 1x1 (base64) — הפיקסל שמוחזר ללקוח המייל
const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
const PNG_BYTES = Uint8Array.from(atob(PNG_B64), (c) => c.charCodeAt(0));

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('t');
    if (token) {
      const base44 = createClientFromRequest(req);
      const existing = await base44.asServiceRole.entities.EmailOpen.filter({ token });
      if (existing.length > 0) {
        const rec = existing[0];
        const now = new Date().toISOString();
        await base44.asServiceRole.entities.EmailOpen.update(rec.id, {
          open_count: (rec.open_count || 0) + 1,
          first_opened_at: rec.first_opened_at || now,
          last_opened_at: now,
        });
      }
    }
  } catch (e) {
    console.error('trackEmailOpen error:', e);
  }
  // תמיד מחזיר את התמונה — גם אם הטוקן לא נמצא, כדי לא לשבור את תצוגת המייל
  return new Response(PNG_BYTES, {
    headers: {
      'Content-Type': 'image/png',
      // 'private' = אותת לפרוקסי משותף (כמו פרוקסי התמונות של Gmail) לא לשמור במטמון —
      // כך שכל פתיחה חוזרת של המייל תבקש את הפיקסל מחדש ותוסיף פתיחה לספירה.
      'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
  });
});