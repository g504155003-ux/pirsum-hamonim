// ספריית PDF.js החינמית (Mozilla) — מריצה את המרת ה-PDF לתמונה בדפדפן.
// הספרייה נטענת באופן עצל (רק כשבאמת יש מודעת PDF), כדי שתקלה בטעינתה
// לא תפיל את כל האתר — ואז הכרטיס פשוט ימשיך להציג את שם העסק.
let pdfjsPromise = null;

const loadPdfJs = () => {
    if (!pdfjsPromise) {
        pdfjsPromise = Promise.all([
            import('pdfjs-dist'),
            import('pdfjs-dist/build/pdf.worker.min.js?url'),
        ]).then(([mod, worker]) => {
            const lib = mod?.GlobalWorkerOptions ? mod : (mod?.default || mod);
            const options = lib?.GlobalWorkerOptions || mod?.default?.GlobalWorkerOptions;
            if (!options || typeof lib?.getDocument !== 'function') {
                throw new Error('pdfjs unavailable');
            }
            options.workerSrc = worker.default;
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

const renderCoverCanvas = async (pdf) => {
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

    return canvas;
};

export async function pdfCoverFile(file) {
    const lib = await loadPdfJs();
    const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
    try {
        const canvas = await renderCoverCanvas(pdf);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
        if (!blob) throw new Error('יצירת התצוגה המקדימה נכשלה.');
        return new File([blob], 'pdf-cover.jpg', {type: 'image/jpeg'});
    } finally {
        await pdf.destroy();
    }
}

const renderFirstPage = async (url) => {
    const pdf = await loadDocument(url);
    try {
        return (await renderCoverCanvas(pdf)).toDataURL('image/jpeg', 0.85);
    } finally {
        await pdf.destroy();
    }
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