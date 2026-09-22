import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { query } = await req.json();

    if (!query || query.trim().length < 1) {
      return Response.json({ dbTerms: [], semanticSuggestions: [] });
    }
    const q = query.trim().toLowerCase();

    // dbTerms: סינון מהיר מהמאגר (ללא LLM) + במקביל הצעות סמנטיות מ-AI
    const [businesses, categories, llmRes] = await Promise.all([
      base44.entities.Business.filter({ is_active: true }, undefined, 1000),
      base44.entities.Category.list(undefined, 500),
      base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `User typed in a search box: "${query}"
This is a Hebrew business directory for the Orthodox Jewish community in Israel and worldwide.
Generate 8-10 concise Hebrew search-term suggestions that capture the user's intent: synonyms, related professions, and expanded concepts.
Examples: "עיצוב" -> עיצוב גרפי, מיתוג, לוגו, פרסום, דפוס. "קייטרינג" -> אירועים, שמחות, בר מצווה, אוכל.
Keep each term short (1-3 words), in Hebrew.
Return ONLY JSON: { "suggestions": ["term1","term2"] }.`,
        response_json_schema: {
          type: "object",
          properties: { suggestions: { type: "array", items: { type: "string" } } }
        }
      }).catch(() => ({ suggestions: [] }))
    ]);

    // איסוף מונחים קיימים במאגר עם עדיפות להתאמת קידומת
    const candidates = [];
    const seen = new Set();
    const add = (label, type, id) => {
      if (!label) return;
      const key = label.toLowerCase();
      if (!key.includes(q) || seen.has(key)) return;
      seen.add(key);
      candidates.push({ label, type, id, startsWith: key.startsWith(q), exact: key === q });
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

    let semanticSuggestions = [];
    if (llmRes && Array.isArray(llmRes.suggestions)) {
      semanticSuggestions = llmRes.suggestions
        .filter(s => s && s.trim().length > 1)
        .slice(0, 10)
        .map(s => ({ label: s.trim(), type: 'הצעה חכמה' }));
    }

    return Response.json({ dbTerms, semanticSuggestions });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}