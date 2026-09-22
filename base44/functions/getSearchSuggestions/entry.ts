import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// אזורים גיאוגרפיים — מיפוי עיר -> אזורים שמכסים אותה
const GUSH_DAN_CITIES = ['בני ברק', 'תל אביב', 'רמת גן', 'גבעתיים', 'חולון', 'בת ים', 'פתח תקווה', 'אור יהודה', 'קרית אונו', 'קריית אונו', 'סביון', 'אלעד', 'יהוד', 'יהוד מונוסון', 'גני תקווה', 'גבעת שמואל', 'ראשון לציון', 'רחובות', 'נס ציונה', 'אזור'];
const MERKAZ_CITIES = ['מודיעין', 'לוד', 'רמלה', 'שוהם', 'נתניה', 'חדרה', 'יבנה', 'אבן יהודה', 'כפר סבא', 'הרצליה', 'רעננה', 'מבשרת ציון', 'אורנית'];
const REGION_NAMES = ['גוש דן', 'מרכז'];
const NATIONAL_TERMS = ['ארצי', 'כל הארץ'];

const regionsForCity = (city) => {
  if (GUSH_DAN_CITIES.includes(city)) return ['גוש דן', 'מרכז'];
  if (MERKAZ_CITIES.includes(city)) return ['מרכז'];
  return [];
};

// כל המקומות שהעסק מוגדר בהם (locations + ערי כתובות)
const businessAreas = (b) => {
  const locs = [
    ...(b.locations || []),
    ...(b.addresses || []).map(a => a.city),
  ].map(l => (l || '').trim().toLowerCase()).filter(Boolean);
  return [...new Set(locs)];
};

// האם העסק משרת את האזור המבוקש (העיר עצמה, ארצי/כל הארץ, או אזור רחב שמכסה את העיר)
const servesRequestedLocation = (business, requested) => {
  const locs = businessAreas(business);
  if (!locs.length) return false;
  if (locs.some(l => NATIONAL_TERMS.includes(l))) return true;
  const req = requested.toLowerCase();
  if (locs.some(l => l === req || l.includes(req))) return true;
  if (REGION_NAMES.includes(requested)) {
    // גוש דן הוא חלק מהמרכז
    if (requested === 'גוש דן' && locs.includes('מרכז')) return true;
    return false;
  }
  return regionsForCity(requested).some(r => locs.includes(r.toLowerCase()));
};

// זיהוי שם מקום (עיר/אזור/ארצי) בתוך השאילתה — כולל תחילית "ב"
const detectLocationInQuery = (paddedQ, candidates) => {
  const sorted = [...candidates].filter(n => n && n.length >= 3).sort((a, b) => b.length - a.length);
  for (const name of sorted) {
    const nl = name.toLowerCase();
    const withB = ' ב' + nl + ' ';
    const plain = ' ' + nl + ' ';
    const idxB = paddedQ.indexOf(withB);
    if (idxB >= 0) return { name, start: idxB, end: idxB + nl.length + 2 };
    const idxPlain = paddedQ.indexOf(plain);
    if (idxPlain >= 0) return { name, start: idxPlain, end: idxPlain + nl.length + 1 };
  }
  return null;
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { query } = await req.json();

    if (!query || query.trim().length < 1) {
      return Response.json({ dbTerms: [], semanticSuggestions: [] });
    }
    const q = query.trim().toLowerCase();
    const paddedQ = ' ' + q + ' ';

    const [businesses, categories, cities] = await Promise.all([
      base44.entities.Business.filter({ is_active: true }, undefined, 1000),
      base44.entities.Category.list(undefined, 500),
      base44.entities.City.list(undefined, 1000).catch(() => []),
    ]);

    // זיהוי אזור בשאילתה (למשל "עיצוב פירות בבני ברק" -> אזור: בני ברק, מהות: עיצוב פירות)
    const locationCandidates = [
      ...REGION_NAMES,
      ...NATIONAL_TERMS,
      ...(Array.isArray(cities) ? cities.map(c => (c.name || '').trim()).filter(Boolean) : []),
    ];
    const locMatch = detectLocationInQuery(paddedQ, locationCandidates);

    let essence = q; // מהות החיפוש בלי האזור
    let locationFilter = null;
    if (locMatch) {
      const cleaned = (paddedQ.slice(0, locMatch.start) + ' ' + paddedQ.slice(locMatch.end))
        .replace(/\s+/g, ' ').trim();
      if (cleaned) {
        essence = cleaned;
        locationFilter = locMatch.name;
      }
    }

    // הצעות סמנטיות מ-AI על בסיס מהות החיפוש בלבד
    const llmRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `User typed in a search box: "${essence}"
This is a Hebrew business directory for the Orthodox Jewish community in Israel and worldwide.
Generate 8-10 concise Hebrew search-term suggestions that capture the user's intent: synonyms, related professions, and expanded concepts.
Examples: "עיצוב" -> עיצוב גרפי, מיתוג, לוגו, פרסום, דפוס. "קייטרינג" -> אירועים, שמחות, בר מצווה, אוכל.
Keep each term short (1-3 words), in Hebrew.
Return ONLY JSON: { "suggestions": ["term1","term2"] }.`,
      response_json_schema: {
        type: "object",
        properties: { suggestions: { type: "array", items: { type: "string" } } }
      }
    }).catch(() => ({ suggestions: [] }));

    let semanticSuggestions = [];
    if (llmRes && Array.isArray(llmRes.suggestions)) {
      semanticSuggestions = llmRes.suggestions
        .filter(s => s && s.trim().length > 1)
        .slice(0, 10)
        .map(s => ({ label: s.trim(), type: 'הצעה חכמה' }));
    }

    // כאשר זוהה אזור — הצג רק עסקים שמשרתים את האזור ומתאימים למהות החיפוש
    if (locationFilter) {
      const tokens = essence.split(/\s+/).filter(t => t.length >= 3);
      const bizScore = (b) => {
        const text = [b.name, ...(b.keywords || []), ...(b.categories || [])].join(' ').toLowerCase();
        if (text.includes(essence)) return 3;
        const hits = tokens.filter(t => text.includes(t)).length;
        return hits > 0 ? Math.min(hits, 2) : 0;
      };
      const bizCandidates = (Array.isArray(businesses) ? businesses : [])
        .map(b => ({ b, score: servesRequestedLocation(b, locationFilter) ? bizScore(b) : 0 }))
        .filter(x => x.score > 0);
      bizCandidates.sort((a, b) => b.score - a.score);
      const dbTerms = bizCandidates.slice(0, 8).map(({ b }) => ({ label: b.name, type: 'עסק', id: b.id }));
      return Response.json({ dbTerms, semanticSuggestions });
    }

    // איסוף מונחים קיימים במאגר עם עדיפות להתאמת קידומת
    const candidates = [];
    const seen = new Set();
    const add = (label, type, id) => {
      if (!label) return;
      const key = label.toLowerCase();
      if (!key.includes(essence) || seen.has(key)) return;
      seen.add(key);
      candidates.push({ label, type, id, startsWith: key.startsWith(essence), exact: key === essence });
    };

    if (Array.isArray(categories)) {
      categories.forEach(c => add(c.name, 'קטגוריה'));
    }
    if (Array.isArray(businesses)) {
      businesses.forEach(b => {
        add(b.name, 'עסק', b.id);
        (b.locations || []).forEach(loc => { if (loc && loc !== 'כל הארץ' && loc !== 'ארצי') add(loc, 'עיר'); });
        (b.addresses || []).forEach(a => { if (a.city) add(a.city, 'עיר'); });
        (b.keywords || []).forEach(kw => add(kw, 'מילת מפתח'));
      });
    }

    // דירוג: התאמה מדויקת לשם עסק ראשונה, אחריה עסקים בהתאמת קידומת,
    // ואז שאר התאמות הקידומת ולבסוף הכללות רגילות
    const rank = (c) =>
      (c.exact && c.type === 'עסק' ? 3 : 0) +
      (c.startsWith && c.type === 'עסק' ? 2 : 0) +
      (c.startsWith && c.type !== 'עסק' ? 1 : 0);
    candidates.sort((a, b) => rank(b) - rank(a));
    const dbTerms = candidates.slice(0, 8).map(({ label, type, id }) => ({ label, type, id }));

    return Response.json({ dbTerms, semanticSuggestions });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}