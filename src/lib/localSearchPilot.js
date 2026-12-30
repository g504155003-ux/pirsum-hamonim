// Local search pilot, December 2026. Keep editor-provided metadata authoritative.
const topics = {
    '6a21daf4903aadd029fb0b15': 'חולצות ובגדי גברים',
    '6a1d85ee75e21d7f2ebbbc86': 'מצעים וטקסטיל לבית',
    '6a3cd142195a49efeb7d263a': 'קייטרינג חלבי ומגשי בוקר',
    '6a16db6b9fcb7b39185664c0': 'בגדים ואופנה',
    '6a5e9f619c7ced63c70f8497': 'מטבחים ונגרות בהתאמה אישית',
    '6a1819f99dfe37244ccfdc47': 'מידע על השקעות בקרקע',
    '69dbb35d9a4ca517b2dd6c9a': 'אביזרים לצילום עצמי',
    '6a1371e91673e528a8c54f50': 'גרפיקה, מיתוג וקופירייטינג',
    '6a217b26206efa84f93a1788': 'השכרת ריהוט לאירועים',
    '6a21d5bb17bacc21121e065c': 'סדנאות אמנות ומתנות בעיצוב אישי',
    '6a1c098db4cb1249e32cac40': 'מפות שולחן, מפיות ואביזרי אירוח',
    '6990fbac4768f62f1fab1783': 'ריהוט משרדי ומוסדי',
    '6a1d650503571a43d8002b9e': 'אוטומציה עסקית',
    '6a1f3e557d7deb62ecf97d71': 'השכלה פיננסית ושוק ההון',
    '6a1ea8b2a148baa76c98d827': 'קצבייה',
    '699359987479e9ad938e81f8': 'שידורים חיים וצילום אירועים',
    '6a1346353d5e2cd873b07678': 'מכשירים, קווים ואביזרים',
    '6a14b6062d00b03c1497f9b0': 'סושי ומנות מהמטבח האסייתי',
    '6a25716e7f109ee86f9af33d': 'מגשים מעוצבים לאירועים',
    '6a1de6817aa642ec5b1e2b8f': 'יצירת מחזיקי מפתחות',
};

export const inLocalPilot = id => Object.hasOwn(topics, id);

export function localProfile(b) {
    if (!inLocalPilot(b?.id)) return null;
    const name = b.name?.trim();
    if (!name) return null;
    const topic = topics[b.id];
    const areas = [...new Set((b.locations || []).filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean))];
    const cities = areas.filter(x => !/^(?:ארצי|מרכז|צפון|דרום|גוש דן|שפלה|אזור |איזור |שרון|כל הארץ)/.test(x));
    const scope = cities.length ? cities : areas;
    const place = scope.slice(0, 3).join(', ');
    const base = name + ' – ' + topic;
    const title = place && base.length + place.length < 65 ? base + ' | ' + place : base;
    const prof = [name, topic, place && 'אזורי פעילות: ' + place].filter(Boolean).join(' · ');
    return {
        title: b.seo_title?.trim() || title,
        description: b.seo_description?.trim() || prof + '. מידע על העסק ודרכי יצירת קשר בפרסום המונים.',
        topic, areas, cities
    };
}
