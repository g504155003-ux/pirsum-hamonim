// בנייה וסנכרון של רשומות BusinessSeoPage (עסק × קטגוריה × עיר).
// הסנכרון אינו הרסני: קודם נוצרים הדפים החסרים, ורק אחרי שהיצירה הצליחה נמחקים דפים שכבר אינם רלוונטיים.

const FIELDS = ['business_name', 'category', 'city', 'business_slug', 'h1_title', 'meta_title', 'meta_description', 'is_active'];
const CHUNK = 200;
const PAGE = 1000;

export function makeSlugPart(text: any): string {
  if (!text) return '';
  return String(text).trim().replace(/\s+/g, '-');
}

/** כל הדפים שאמורים להיות לעסק, לפי slug ייחודי */
export function buildBusinessSeoPages(biz: any): any[] {
  const categories = (biz.categories || []).filter(Boolean);
  const addressCities = (biz.addresses || []).map((a: any) => a?.city).filter(Boolean);
  const cities = [...new Set([...(biz.locations || []).filter(Boolean), ...addressCities])];
  const businessSlugPart = makeSlugPart(biz.name);

  const bySlug = new Map<string, any>();
  for (const category of categories) {
    for (const city of cities) {
      const slug = `${businessSlugPart}/${makeSlugPart(category)}/${makeSlugPart(city)}`;
      if (bySlug.has(slug)) continue;
      bySlug.set(slug, {
        business_id: biz.id,
        business_name: biz.name,
        category,
        city,
        slug,
        business_slug: businessSlugPart,
        h1_title: `${biz.name} - ${category} - ${city}`,
        meta_title: `${biz.name} | ${category} ב${city} | פרסום המונים`,
        meta_description: `מחפשים ${category} ב${city}? הכירו את ${biz.name}. ${biz.description ? String(biz.description).substring(0, 100) : ''}`,
        is_active: biz.is_active || false,
      });
    }
  }
  return [...bySlug.values()];
}

/** משווה בין הדפים הקיימים לרצויים ומבצע רק את ההפרש. שגיאה ביצירה נזרקת לפני כל מחיקה. */
export async function syncBusinessSeoPages(db: any, biz: any) {
  const desired = buildBusinessSeoPages(biz);

  const existing: any[] = [];
  for (let skip = 0; ; skip += PAGE) {
    const batch = await db.BusinessSeoPage.filter({ business_id: biz.id }, 'created_date', PAGE, skip);
    existing.push(...(batch || []));
    if (!batch || batch.length < PAGE) break;
  }

  const existingBySlug = new Map<string, any>();
  const obsolete: string[] = [];
  for (const page of existing) {
    if (existingBySlug.has(page.slug)) obsolete.push(page.id); // כפילות
    else existingBySlug.set(page.slug, page);
  }

  const toCreate: any[] = [];
  const toUpdate: any[] = [];
  const desiredSlugs = new Set<string>();
  for (const page of desired) {
    desiredSlugs.add(page.slug);
    const current = existingBySlug.get(page.slug);
    if (!current) toCreate.push(page);
    else if (FIELDS.some((f) => current[f] !== page[f])) toUpdate.push({ id: current.id, ...page });
  }
  for (const [slug, page] of existingBySlug) {
    if (!desiredSlugs.has(slug)) obsolete.push(page.id);
  }

  for (let i = 0; i < toCreate.length; i += CHUNK) {
    await db.BusinessSeoPage.bulkCreate(toCreate.slice(i, i + CHUNK));
  }
  for (let i = 0; i < toUpdate.length; i += CHUNK) {
    await db.BusinessSeoPage.bulkUpdate(toUpdate.slice(i, i + CHUNK));
  }
  for (let i = 0; i < obsolete.length; i += CHUNK) {
    await db.BusinessSeoPage.deleteMany({ id: { $in: obsolete.slice(i, i + CHUNK) } });
  }

  return {
    total: desired.length,
    created: toCreate.length,
    updated: toUpdate.length,
    removed: obsolete.length,
  };
}
