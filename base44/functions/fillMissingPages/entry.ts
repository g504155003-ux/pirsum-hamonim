/**
 * fillMissingPages — השלמה לילית של דפים חסרים, במקום הריצות על כל עדכון עסק.
 * 1. דפי קטגוריה × עיר בלי טקסט: עד max_ai דפים בלילה (כל דף = קריאת AI אחת), עסקים חדשים קודם.
 * 2. דפי SEO לעסק (בלי AI): סנכרון עסקים שחסרים להם דפים, עד max_businesses בלילה.
 * dry_run: true — סופר בלבד, בלי ליצור כלום.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { isAdminOrService } from '../../shared/authGuards.ts';
import { buildBusinessSeoPages, syncBusinessSeoPages } from '../../shared/businessSeoPages.ts';

const PAGE = 1000;
const SLUG_CHUNK = 150;
const TIME_LIMIT_MS = 200000;

const clamp = (value, fallback, max) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.floor(n), max) : fallback;
};

// אותו חישוב slug כמו ב-onBusinessCreated וב-generateCategoryCity
const categoryCitySlug = (category, city) => `${category}-${city}`
  .trim()
  .replace(/\s+/g, '-')
  .replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');

async function listAll(entity, query, sort, fields) {
  const rows = [];
  for (let skip = 0; ; skip += PAGE) {
    const batch = await entity.filter(query, sort, PAGE, skip, fields);
    rows.push(...(batch || []));
    if (!batch || batch.length < PAGE) return rows;
  }
}

async function inBatches(items, size, startedAt, work) {
  for (let i = 0; i < items.length; i += size) {
    if (Date.now() - startedAt > TIME_LIMIT_MS) return;
    await Promise.all(items.slice(i, i + size).map(work));
  }
}

export default async function (req) {
  const startedAt = Date.now();
  try {
    const base44 = createClientFromRequest(req);
    if (!(await isAdminOrService(base44))) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const dryRun = body?.dry_run === true;
    const maxAi = clamp(body?.max_ai, 10, 30);
    const maxBusinesses = clamp(body?.max_businesses, 45, 45); // Base44 מגביל ל-50 פעולות bulkCreate בדקה
    const db = base44.asServiceRole.entities;

    const businesses = await listAll(db.Business, { is_active: true }, '-created_date');

    // ===== דפי SEO לעסק (ללא AI) =====
    const seoPages = await listAll(db.BusinessSeoPage, {}, 'created_date', ['id', 'business_id', 'slug']);
    const slugsByBusiness = new Map();
    for (const page of seoPages) {
      if (!slugsByBusiness.has(page.business_id)) slugsByBusiness.set(page.business_id, new Set());
      slugsByBusiness.get(page.business_id).add(page.slug);
    }
    const incomplete = businesses.filter((biz) => {
      const have = slugsByBusiness.get(biz.id);
      return buildBusinessSeoPages(biz).some((page) => !have?.has(page.slug));
    });
    const seo = { businesses_missing: incomplete.length, synced: 0, created: 0, errors: 0 };
    if (!dryRun) {
      await inBatches(incomplete.slice(0, maxBusinesses), 3, startedAt, async (biz) => {
        try {
          const result = await syncBusinessSeoPages(db, biz);
          seo.synced++;
          seo.created += result.created;
        } catch (err) {
          seo.errors++;
          console.error('seo sync failed:', biz.id, err?.message);
        }
      });
    }

    // ===== דפי קטגוריה × עיר (AI) =====
    const wanted = new Map();
    for (const biz of businesses) {
      const categories = [...new Set([...(biz.categories || []), biz.main_category].filter(Boolean))];
      const cities = (biz.locations || []).map((l) => l?.trim()).filter(Boolean);
      for (const category of categories) {
        for (const city of cities) {
          const slug = categoryCitySlug(category, city);
          if (slug && !wanted.has(slug)) wanted.set(slug, { slug, category, city });
        }
      }
    }

    const slugs = [...wanted.keys()];
    const filled = new Set();
    const empty = new Set();
    const chunks = [];
    for (let i = 0; i < slugs.length; i += SLUG_CHUNK) chunks.push(slugs.slice(i, i + SLUG_CHUNK));
    for (let i = 0; i < chunks.length; i += 5) {
      await Promise.all(chunks.slice(i, i + 5).map(async (chunk) => {
        const rows = await listAll(db.CategoryCityPage, { slug: { $in: chunk } }, 'created_date', ['id', 'slug', 'intro_paragraph']);
        for (const row of rows) (row.intro_paragraph ? filled : empty).add(row.slug);
      }));
    }

    const missing = [...wanted.values()].filter((item) => !filled.has(item.slug));
    const category = { wanted: wanted.size, missing: missing.length, generated: 0, errors: 0 };
    if (!dryRun) {
      await inBatches(missing.slice(0, maxAi), 3, startedAt, async (item) => {
        try {
          await base44.asServiceRole.functions.invoke('generateCategoryCity', {
            category: item.category,
            city: item.city,
            force_regenerate: empty.has(item.slug),
          });
          category.generated++;
        } catch (err) {
          category.errors++;
          console.error('category page failed:', item.slug, err?.message);
        }
      });
    }

    const summary = { success: true, dry_run: dryRun, active_businesses: businesses.length, seo, category, ms: Date.now() - startedAt };
    console.log('fillMissingPages:', JSON.stringify(summary));
    return Response.json(summary);
  } catch (error) {
    console.error('fillMissingPages error:', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
