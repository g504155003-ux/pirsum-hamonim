// ============================================================
// SINGLE SOURCE OF TRUTH for business location filtering logic
// Used by: CategoryCityLinks (menu) and CategoryCity (page)
// ============================================================

export const CITY_NEIGHBORHOODS = {
    'ירושלים': ['מאה שערים','גאולה','בית ישראל','הבוכרים','מקור ברוך','סנהדריה','סנהדריה מורחבת','רוממה','הר נוף','רמת שלמה','שמואל הנביא','בית וגן','נווה יעקב','קריית בעלז','קריית צאנז ירושלים','גבעת שאול','רמת אשכול','מעלות דפנה','גבעת המבתר','רמות','קריית משה ירושלים','קריית מטרסדורף'],
    'בני ברק': ['רמת אלחנן','קריית הרצוג','פרדס כץ','שיכון ו','שיכון ג',"קריית ויז'ניץ",'קריית נדבורנה'],
    'בית שמש': ['רמת בית שמש א','רמת בית שמש ב','רמת בית שמש ג','רמת בית שמש ד','רמת בית שמש ה','חפציבה','הקריה החרדית'],
    'מודיעין עילית': ['קריית ספר','ברכפלד','אחוזת ברכפלד'],
    'ביתר עילית': ['גבעה A','גבעה B','גבעה C','גבעה D'],
    'אלעד': ['מרכז העיר אלעד','נוף איילון','שער העיר'],
    'רכסים': ['רכסים מרכז','שכונת הפרחים'],
    'עמנואל': ['עמנואל מרכז','נווה אורנים'],
    'קריית יערים': ['טלז סטון מרכז'],
    'תפרח': ['תפרח מרכז'],
    'אשדוד': ['רובע ג','רובע ז','רובע ח','רובע יג'],
    'פתח תקווה': ['הדר גנים','עמישב'],
    'נתניה': ['קריית צאנז נתניה','רמת אפרים','קריית נורדאו'],
    'חיפה': ['הדר חיפה','נווה שאנן חיפה'],
    'צפת': ['קריית חב"ד צפת','כנען'],
    'טבריה': ['קריית שמואל טבריה'],
    'נתיבות': ['נווה שרון','נווה נוי'],
    'אופקים': ['שפירא','מישור הגפן'],
    'אשקלון': ['ברנע'],
    'קריית גת': ['כרמי גת'],
    'רחובות': ['קריית משה רחובות'],
    'רמלה': ['קריית האמנים','שכונת גני דן'],
    'לוד': ['רמת אשכול לוד','גני איילון'],
    'בית שאן': ['קריית רבין'],
    'ערד': ['רננים','חלמיש'],
    'חריש': ['הפרחים חריש','אבני חן'],
    'גבעת זאב': ['גבעת זאב מרכז','אגוז'],
    'קריית מלאכי': ['קריית שמואל קריית מלאכי'],
    'קריית שמונה': ['קריית יוסף'],
    'חדרה': ['גבעת אולגה'],
    'רעננה': ['קריית שרת רעננה'],
    'כפר סבא': ['שכונת עליה'],
    'הרצליה': ['נווה ישראל'],
    'תל אביב - יפו': ['נווה שאנן תל אביב','יד אליהו'],
    'בת ים': ['רמת הנשיא'],
    'חולון': ['קריית שרת חולון'],
    'ראשון לציון': ['רמת אליהו'],
    'רמת גן': ['שכונת הבילויים'],
    'גבעתיים': ['גבעת רמב"ם'],
    'פרדס חנה': ['נווה אשר'],
    'זכרון יעקב': ['שכונת מול היקב'],
    'טירת כרמל': ['גלי כרמל'],
    'נהריה': ['עין שרה'],
    'עפולה': ['עפולה עילית'],
    'נצרת עילית': ['הר יונה'],
    'דימונה': ['שכונת השחר'],
    'שדרות': ['שכונת האחוזה'],
    'אילת': ['שחמון'],
    'גני מודיעין': ['גני מודיעין מרכז'],
    'כוכב יעקב': ['כוכב יעקב מרכז'],
    'כפר חב"ד': ['כפר חב"ד א','כפר חב"ד ב'],
    'יד בנימין': ['יד בנימין מרכז'],
    'מירון': ['מירון מרכז'],
    'עמוקה': ['עמוקה מרכז'],
    'יסוד המעלה': ['יסוד המעלה מרכז'],
    'יבנאל': ['יבנאל המושבה'],
};

export const MAIN_CITIES = [
    'ארצי','ירושלים','בני ברק','בית שמש','מודיעין עילית','ביתר עילית','אלעד','רכסים','עמנואל',
    'קריית יערים','תפרח','אשדוד','פתח תקווה','נתניה','חיפה','צפת','טבריה','נתיבות','אופקים',
    'אשקלון','קריית גת','רחובות','רמלה','לוד','בית שאן','ערד','יבנאל','חריש','גבעת זאב',
    'קריית מלאכי','קריית שמונה','חדרה','רעננה','כפר סבא','הרצליה','תל אביב - יפו','בת ים',
    'חולון','ראשון לציון','רמת גן','גבעתיים','פרדס חנה','זכרון יעקב','טירת כרמל','נהריה',
    'עפולה','נצרת עילית','דימונה','שדרות','אילת','גני מודיעין','כוכב יעקב','כפר חב"ד',
    'יד בנימין','מירון','עמוקה','יסוד המעלה',
];

// Build reverse map: neighborhood → parent city
export const NEIGHBORHOOD_TO_CITY = Object.entries(CITY_NEIGHBORHOODS).reduce((acc, [city, hoods]) => {
    hoods.forEach(h => { acc[h] = city; });
    return acc;
}, {});

/**
 * Given a business, returns the full expanded set of locations it should appear under.
 * - No locations or has 'ארצי' → all cities + neighborhoods
 * - Main city → city + all its neighborhoods
 * - Neighborhood → neighborhood + its parent city
 */
export function getExpandedLocations(business) {
    const rawLocations = new Set();
    (business.locations || []).forEach(l => { if (l?.trim()) rawLocations.add(l.trim()); });
    (business.addresses || []).forEach(a => { if (a.city?.trim()) rawLocations.add(a.city.trim()); });

    // Fallback: no locations → treat as ארצי
    if (rawLocations.size === 0) rawLocations.add('ארצי');

    const expanded = new Set(rawLocations);

    if (rawLocations.has('ארצי')) {
        // ארצי → expand to every city and neighborhood
        Object.keys(CITY_NEIGHBORHOODS).forEach(city => expanded.add(city));
        Object.values(CITY_NEIGHBORHOODS).forEach(hoods => hoods.forEach(h => expanded.add(h)));
        MAIN_CITIES.forEach(c => expanded.add(c));
    } else {
        rawLocations.forEach(loc => {
            // If it's a main city → add its neighborhoods
            if (CITY_NEIGHBORHOODS[loc]) {
                CITY_NEIGHBORHOODS[loc].forEach(n => expanded.add(n));
            }
            // If it's a neighborhood → add its parent city
            const parent = NEIGHBORHOOD_TO_CITY[loc];
            if (parent) expanded.add(parent);
        });
    }

    return expanded;
}

/**
 * Given a target city/neighborhood, returns all locations a business must have
 * to be considered "in" that city (city + its neighborhoods, or neighborhood + its parent city).
 */
export function getMatchingLocationsForCity(city) {
    const matching = new Set([city]);
    if (CITY_NEIGHBORHOODS[city]) {
        CITY_NEIGHBORHOODS[city].forEach(n => matching.add(n));
    }
    const parent = NEIGHBORHOOD_TO_CITY[city];
    if (parent) matching.add(parent);
    return matching;
}

/**
 * Returns true only if the business is explicitly defined in this city/neighborhood
 * (not via the national "ארצי" fallback, and not merely because a neighborhood's parent city
 * was listed). Used to decide whether a category+city page is worth indexing — same rule as the sitemap.
 * A neighborhood listing also counts for its parent city.
 */
export function businessExplicitlyMatchesCategoryCity(business, category, city) {
    const hasCategory = (business.categories || []).includes(category) || business.main_category === category;
    if (!hasCategory) return false;
    const raw = new Set();
    (business.locations || []).forEach(l => { if (typeof l === 'string' && l.trim()) raw.add(l.trim()); });
    (business.addresses || []).forEach(a => { if (a && typeof a.city === 'string' && a.city.trim()) raw.add(a.city.trim()); });
    raw.delete('ארצי');
    if (raw.has(city)) return true;
    for (const loc of raw) {
        if (NEIGHBORHOOD_TO_CITY[loc] === city) return true;
    }
    return false;
}

/**
 * Returns true if a business should appear on a given category+city page.
 */
export function businessMatchesCategoryCity(business, category, city) {
    const hasCategory = (business.categories || []).includes(category) || business.main_category === category;
    if (!hasCategory) return false;

    // "ארצי" page → show all businesses in that category
    if (city === 'ארצי') return true;

    const expanded = getExpandedLocations(business);
    return expanded.has(city);
}