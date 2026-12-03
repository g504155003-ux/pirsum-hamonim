/**
 * getBusinessByShortId
 * מקבל shortId (6/8 תווים ראשונים של ID) ומחזיר את העסק התואם.
 * השליפה ישירה: אינדקס BusinessShortId מחזיק shortId -> מזהה עסק מלא,
 * ואז קוראים לעסק בודד לפי המזהה. אין סריקה של כל טבלת העסקים בכל טעינה.
 * מחזיר אך ורק שדות ציבוריים — פרטי בעל העסק, רשימות נמענים, טוקנים ונתוני
 * תשלום/אימות אינם נשלחים לדפדפן.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// רשימת השדות הציבוריים המוחזרים לדף העסק
const PUBLIC_FIELDS = [
    'id',
    'name',
    'description',
    'detailed_description',
    'business_video_url',
    'locations',
    'addresses',
    'categories',
    'main_category',
    'sub_category',
    'image_urls',
    'temporary_image_url',
    'temporary_image_expiry_date',
    'pdf_files',
    'website_url',
    'phone_numbers',
    'accept_contact_from_website',
    'view_count',
    'is_active',
    'payment_plan',
    'promotion_points',
    'opening_hours',
    'seo_title',
    'seo_description',
    'keywords',
    'is_landing_page_active',
    'landing_page_config',
    'created_date'
];

function pickPublic(business: any) {
    const result: Record<string, any> = {};
    for (const key of PUBLIC_FIELDS) {
        if (business[key] !== undefined) result[key] = business[key];
    }
    return result;
}

// מטמון קצר בזיכרון — מונע פניות חוזרות לאותו עסק בזמן עומס
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; business: any }>();

function readCache(shortId: string) {
    const hit = cache.get(shortId);
    if (!hit) return null;
    if (Date.now() - hit.at > CACHE_TTL_MS) {
        cache.delete(shortId);
        return null;
    }
    return hit.business;
}

function writeCache(shortId: string, business: any) {
    if (cache.size > 500) cache.clear();
    cache.set(shortId, { at: Date.now(), business });
}

async function loadById(base44: any, businessId: string) {
    try {
        const business = await base44.asServiceRole.entities.Business.get(businessId);
        return business && business.id === businessId ? business : null;
    } catch {
        return null;
    }
}

Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    try {
        const { short_id } = await req.json().catch(() => ({}));
        if (!short_id || (short_id.length !== 8 && short_id.length !== 6)) {
            return Response.json({ error: 'short_id חסר או לא תקין' }, { status: 400 });
        }

        const cached = readCache(short_id);
        if (cached) return Response.json({ business: cached });

        // שלב 1: שליפה ישירה מהאינדקס (מאוחסן ב-6 תווים, אימות מול המזהה המלא)
        const indexRows = await base44.asServiceRole.entities.BusinessShortId.filter(
            { short_id: short_id.slice(0, 6) }, undefined, 10
        );
        for (const row of indexRows || []) {
            if (!row?.business_id || !row.business_id.startsWith(short_id)) continue;
            const business = await loadById(base44, row.business_id);
            if (business) {
                const publicBusiness = pickPublic(business);
                writeCache(short_id, publicBusiness);
                return Response.json({ business: publicBusiness });
            }
        }

        // שלב 2: עסק חדש שטרם נרשם באינדקס — בדיקה בעסקים האחרונים בלבד (בקשה אחת)
        const recent = await base44.asServiceRole.entities.Business.list('-created_date', 500);
        const match = (recent || []).find(b => b?.id && b.id.startsWith(short_id));
        if (!match) return Response.json({ error: 'לא נמצא' }, { status: 404 });

        const publicBusiness = pickPublic(match);
        try {
            await base44.asServiceRole.entities.BusinessShortId.create({
                short_id: short_id.slice(0, 6),
                business_id: match.id
            });
        } catch (err) {
            // האינדקס יתעדכן בניסיון הבא — הלוג מאפשר לאבחן כשל כתיבה
            console.error('index write failed:', err?.message || String(err));
        }
        writeCache(short_id, publicBusiness);
        return Response.json({ business: publicBusiness });

    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
});