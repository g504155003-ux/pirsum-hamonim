// ספריית PDF.js החינמית (Mozilla) — מריצה את המרת ה-PDF לתמונה בדפדפן.
// הספרייה נטענת באופן עצל (רק כשבאמת יש מודעת PDF), כדי שתקלה בטעינתה
// לא תפיל את כל האתר — ואז הכרטיס פשוט ימשיך להציג את שם העסק.
let pdfjsPromise = null;

// הספרייה נטענת מ-CDN ולא נארזת לתוך האתר — כך שגם אם החבילה חסרה בסביבת הבנייה,
// האתר נבנה כרגיל וההמרה פשוט לא תתבצע.
const PDFJS_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';

const loadScript = (src) => new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
        if (existing.dataset.loaded === 'true') { resolve(); return; }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error(`failed to load ${src}`)), { once: true });
        return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
    script.onerror = () => reject(new Error(`failed to load ${src}`));
    document.head.appendChild(script);
});

const loadPdfJs = () => {
    if (!pdfjsPromise) {
        pdfjsPromise = loadScript(`${PDFJS_BASE}/pdf.min.js`)
            .then(() => {
                const lib = window.pdfjsLib;
                if (!lib || typeof lib.getDocument !== 'function') {
                    throw new Error('pdfjs unavailable');
                }
                lib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.js`;
                return lib;
            }).catch((err) => {
                pdfjsPromise = null;
                throw err;
            });
    }
    return pdfjsPromise;
};

const CACHE_PREFIX = 'promo_pdf_img:';
const memory = new Map();
const pending = new Map();

export const isPdfUrl = (url) => !!url && /\.pdf([?#]|$)/i.test(url);

const readStored = (url) => {
    try {
        return localStorage.getItem(CACHE_PREFIX + url);
    } catch {
        return null;
    }
};

const storeInCache = (url, dataUrl) => {
    if (dataUrl.length > 1500000) return;
    try {
        localStorage.setItem(CACHE_PREFIX + url, dataUrl);
    } catch {
        // אין מקום באחסון — נסתפק במטמון שבזיכרון
    }
};

/** טעינת ה-PDF: קודם כמחרוזת בייטים (עמיד יותר), ואם לא — ישירות מה-URL */
const loadDocument = async (url) => {
    const pdfjsLib = await loadPdfJs();
    try {
        const res = await fetch(url, { mode: 'cors' });
        if (res.ok) {
            const data = await res.arrayBuffer();
            return await pdfjsLib.getDocument({ data }).promise;
        }
    } catch {
        // ממשיכים לניסיון השני
    }
    return pdfjsLib.getDocument({ url }).promise;
};

const renderFirstPage = async (url) => {
    const pdf = await loadDocument(url);
    const page = await pdf.getPage(1);
    const unscaled = page.getViewport({ scale: 1 });
    const scale = Math.min(2, 1000 / Math.max(1, unscaled.width), 1200 / Math.max(1, unscaled.height));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: context, viewport }).promise;

    return canvas.toDataURL('image/jpeg', 0.85);
};

/**
 * המרת העמוד הראשון של מודעת PDF לתמונת נתיב נתונים.
 * התוצאה נשמרת במטמון כדי שלא תבוצע המרה חוזרת בכל רינדור.
 */
export async function pdfToImageUrl(url) {
    if (!url) return null;
    if (memory.has(url)) return memory.get(url);

    const stored = readStored(url);
    if (stored) {
        memory.set(url, stored);
        return stored;
    }

    if (pending.has(url)) return pending.get(url);

    const job = renderFirstPage(url)
        .then((dataUrl) => {
            memory.set(url, dataUrl);
            storeInCache(url, dataUrl);
            return dataUrl;
        })
        .finally(() => pending.delete(url));

    pending.set(url, job);
    return job;
}