/**
 * אותיות שירות בעברית שיש להתעלם מהן בתחילת מילה
 * כולל: ו, ב, ל, מ, ה, כ, ש, מ, ה
 */
const SERVICE_LETTERS = /^[ובלמהכשד]/;

/**
 * מנרמל מילה — מסיר אותיות שירות מתחילתה
 */
function stripServiceLetters(word) {
    let w = word;
    // מסיר עד 2 אותיות שירות ברצף (למשל "שב" = ש+ב)
    for (let i = 0; i < 2; i++) {
        if (SERVICE_LETTERS.test(w) && w.length > 1) {
            w = w.slice(1);
        } else {
            break;
        }
    }
    return w;
}

/**
 * מחזיר מערך גרסאות של מילה (עם ובלי אותיות שירות)
 */
function wordVariants(word) {
    const stripped = stripServiceLetters(word);
    const variants = new Set([word, stripped]);
    // גם גרסה עם ו/ב/ל בתחילה למקרה שהמילה הקלודה ללא אות שירות
    if (word.length > 1) {
        variants.add('ו' + word);
        variants.add('ב' + word);
        variants.add('ל' + word);
    }
    return Array.from(variants);
}

/**
 * בודק האם טקסט מכיל את המילה (עם התעלמות מאותיות שירות)
 */
function textContainsWord(text, queryWord) {
    if (!text) return false;
    const lowerText = text.toLowerCase();
    const lowerQuery = queryWord.toLowerCase();

    // בדיקה ישירה
    if (lowerText.includes(lowerQuery)) return true;

    // נרמול הטקסט — מחלק לפי רווחים ובודק כל מילה
    const stripped = stripServiceLetters(lowerQuery);
    if (stripped !== lowerQuery && lowerText.includes(stripped)) return true;

    // בדיקת גרסאות עם אותיות שירות
    const variants = wordVariants(lowerQuery);
    return variants.some(v => lowerText.includes(v));
}

/**
 * מחזיר את המקור הראשי שבו נמצאה התאמה
 * priority: name > categories > city > description > detailed_description > recommendations
 */
function getMatchSource(business, queryWords, recTexts) {
    for (const word of queryWords) {
        if (textContainsWord(business.name, word)) return 'שם העסק';
    }
    for (const word of queryWords) {
        if (business.categories?.some(c => textContainsWord(c, word))) return 'קטגוריה';
    }
    for (const word of queryWords) {
        const cities = [
            ...(business.locations || []),
            ...(business.addresses || []).map(a => a.city).filter(Boolean),
        ];
        if (cities.some(c => textContainsWord(c, word))) return 'עיר';
    }
    for (const word of queryWords) {
        if (textContainsWord(business.description, word)) return 'תיאור';
    }
    for (const word of queryWords) {
        if (textContainsWord(business.detailed_description, word)) return 'מידע מפורט';
    }
    for (const word of queryWords) {
        if (business.phone_numbers?.some(p => textContainsWord(p?.number, word))) return 'טלפון';
    }
    for (const word of queryWords) {
        if (textContainsWord(business.website_url, word)) return 'אתר';
    }
    for (const word of queryWords) {
        if (textContainsWord(business.seo_title, word) || textContainsWord(business.seo_description, word)) return 'SEO';
    }
    for (const word of queryWords) {
        if (business.pdf_files?.some(f => textContainsWord(f?.name, word) || textContainsWord(f?.original_filename, word))) return 'מסמך';
    }
    if (recTexts?.length) {
        for (const word of queryWords) {
            if (recTexts.some(r => textContainsWord(r, word))) return 'המלצה';
        }
    }
    return null;
}

/**
 * פונקציה ראשית — מסננת עסקים לפי שאילתת חיפוש
 * @param {Array} businesses - רשימת עסקים
 * @param {string} query - מחרוזת חיפוש
 * @param {Object} recsByBusinessId - מפה של business_id → מערך טקסטי המלצות
 * @returns {Array} רשימת { business, matchSource } ממוינת לפי רלוונטיות
 */
export function searchBusinesses(businesses, query, recsByBusinessId = {}) {
    if (!query || query.trim().length === 0) return businesses.map(b => ({ business: b, matchSource: null }));

    // פיצול למילים, סינון מילים קצרות מדי
    const words = query.trim().split(/\s+/).filter(w => w.length >= 1);
    if (words.length === 0) return [];

    const results = [];

    for (const business of businesses) {
        const recTexts = (recsByBusinessId[business.id] || []);

        // כל המילים חייבות להימצא (AND) — בכל שדה שהוא
        const allWordsMatch = words.every(word => {
            return (
                textContainsWord(business.name, word) ||
                business.categories?.some(c => textContainsWord(c, word)) ||
                business.locations?.some(l => textContainsWord(l, word)) ||
                business.addresses?.some(a => textContainsWord(a.city, word) || textContainsWord(a.street, word)) ||
                textContainsWord(business.description, word) ||
                textContainsWord(business.detailed_description, word) ||
                business.phone_numbers?.some(p => textContainsWord(p?.number, word)) ||
                textContainsWord(business.website_url, word) ||
                textContainsWord(business.seo_title, word) ||
                textContainsWord(business.seo_description, word) ||
                business.pdf_files?.some(f => textContainsWord(f?.name, word) || textContainsWord(f?.original_filename, word)) ||
                recTexts.some(r => textContainsWord(r, word))
            );
        });

        if (allWordsMatch) {
            const matchSource = getMatchSource(business, words, recTexts);
            results.push({ business, matchSource });
        }
    }

    // מיון: שם העסק קודם, אחר כך קטגוריה, עיר, תיאור, המלצה
    const priority = { 'שם העסק': 0, 'קטגוריה': 1, 'עיר': 2, 'תיאור': 3, 'מידע מפורט': 4, 'טלפון': 5, 'אתר': 5, 'SEO': 6, 'מסמך': 6, 'המלצה': 7 };
    results.sort((a, b) => (priority[a.matchSource] ?? 9) - (priority[b.matchSource] ?? 9));

    return results;
}