import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// פונקציה לשליפת נתוני אנליטיקס עבור עסק אחד או כל העסקים
// supports: { businessId } for single, or {} for all (admin only)

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await req.json().catch(() => ({}));
        const { businessId } = body || {};

        // אם אין businessId — רק אדמין יכול לראות הכל
        if (!businessId && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        // שליפת events
        let events;
        // העסק נלקח כאן ומשמש גם בסיכום הבודד שבהמשך (ספירת תמונות ומיילים)
        let business = null;
        if (businessId) {
            // וידוא שהמשתמש הוא הבעלים או אדמין
            const found = await base44.asServiceRole.entities.Business.filter({ id: businessId });
            business = (Array.isArray(found) ? found[0] : (found?.items || [])[0]) || null;
            if (!business) return Response.json({ error: 'Business not found' }, { status: 404 });

            const isOwner = business.created_by === user.email || business.owner_email === user.email;
            if (!isOwner && user.role !== 'admin') {
                return Response.json({ error: 'Forbidden' }, { status: 403 });
            }

            events = await base44.asServiceRole.entities.BusinessAnalyticsEvent.filter({ business_id: businessId });
        } else {
            // אדמין — כל האירועים
            events = await base44.asServiceRole.entities.BusinessAnalyticsEvent.list();
        }

        // שליפת הודעות קשר והמלצות
        let contactMessages = [];
        let recommendations = [];
        if (businessId) {
            [contactMessages, recommendations] = await Promise.all([
                base44.asServiceRole.entities.ContactMessage.filter({ business_id: businessId }).catch(() => []),
                base44.asServiceRole.entities.Recommendation.filter({ business_id: businessId }).catch(() => []),
            ]);
        } else {
            [contactMessages, recommendations] = await Promise.all([
                base44.asServiceRole.entities.ContactMessage.list().catch(() => []),
                base44.asServiceRole.entities.Recommendation.list().catch(() => []),
            ]);
        }

        // מספר המיילים הפרסומיים / בקשת המלצה שנשלחו מאז פרסום העסק — נספר ב-total_recipients_sent
        // (מתעדכן ב-savePromotionBatch עבור כל שליחה, גם דרך Resend וגם דרך Gmail פרטי).
        const promoEmailsFor = (b) => b?.total_recipients_sent || 0;

        // חישוב breakdowns
        const now = new Date();
        const h24 = new Date(now - 24 * 60 * 60 * 1000);
        const w7 = new Date(now - 7 * 24 * 60 * 60 * 1000);
        const m30 = new Date(now - 30 * 24 * 60 * 60 * 1000);

        const summarize = (evts) => ({
            phone_revealed: evts.filter(e => e.event_type === 'phone_revealed').length,
            phone_call: evts.filter(e => e.event_type === 'phone_call').length,
            whatsapp_click: evts.filter(e => e.event_type === 'whatsapp_click').length,
            website_click: evts.filter(e => e.event_type === 'website_click').length,
            contact_form_submit: evts.filter(e => e.event_type === 'contact_form_submit').length,
            total: evts.length,
        });

        const filterByTime = (evts, since) =>
            evts.filter(e => e.timestamp && new Date(e.timestamp) >= since);

        const result = {
            all: summarize(events),
            last_24h: summarize(filterByTime(events, h24)),
            last_7d: summarize(filterByTime(events, w7)),
            last_30d: summarize(filterByTime(events, m30)),
            event_count: events.length,
        };

        // אם all — קבץ לפי עסק
        if (!businessId) {
            const byBusiness = {};
            for (const e of events) {
                if (!byBusiness[e.business_id]) {
                    byBusiness[e.business_id] = [];
                }
                byBusiness[e.business_id].push(e);
            }

            // שלוף את כל העסקים
            const allBusinesses = await base44.asServiceRole.entities.Business.list();
            // סנן: רק עסקים שאושרו לפחות פעם אחת (is_active=true, או שיש current_month_start_date, או שנשלחו מיילים, או שמשולם)
            const businesses = allBusinesses.filter(b =>
                b.is_active ||
                b.current_month_start_date ||
                (b.total_recipients_sent && b.total_recipients_sent > 0) ||
                b.payment_status === 'paid'
            );
            const businessMap = {};
            for (const b of businesses) {
                businessMap[b.id] = b;
            }

            // בניית מפות לספירות
            const contactByBusiness = {};
            for (const cm of contactMessages) {
                contactByBusiness[cm.business_id] = (contactByBusiness[cm.business_id] || 0) + 1;
            }
            const recByBusiness = {};
            for (const r of recommendations) {
                recByBusiness[r.business_id] = (recByBusiness[r.business_id] || 0) + 1;
            }

            // ספירת מועדפים לכל עסק (aggregate יחיד)
            const favByBusiness = {};
            try {
                const favAgg = await base44.asServiceRole.entities.Favorite.aggregate({ groupBy: 'business_id' });
                for (const r of (favAgg?.rows || [])) {
                    if (r.business_id) favByBusiness[r.business_id] = r.count || 0;
                }
            } catch (_) {}
            const imageCountFor = (b) => (Array.isArray(b?.image_urls) ? b.image_urls.length : 0) + (b?.temporary_image_url ? 1 : 0);

            const perBusiness = Object.entries(byBusiness)
                .filter(([bid]) => businessMap[bid]) // רק עסקים שעברו סינון
                .map(([bid, evts]) => ({
                    business_id: bid,
                    business_name: businessMap[bid]?.name || bid,
                    owner_email: businessMap[bid]?.owner_email || '',
                    phone_numbers: Array.isArray(businessMap[bid]?.phone_numbers) ? businessMap[bid].phone_numbers : [],
                    view_count: businessMap[bid]?.view_count || 0,
                    image_count: imageCountFor(businessMap[bid]),
                    promotion_emails_sent: promoEmailsFor(businessMap[bid]),
                    contact_messages_count: contactByBusiness[bid] || 0,
                    recommendations_count: recByBusiness[bid] || 0,
                    favorites_count: favByBusiness[bid] || 0,
                    ...summarize(evts),
                    last_24h: summarize(filterByTime(evts, h24)),
                    last_7d: summarize(filterByTime(evts, w7)),
                    last_30d: summarize(filterByTime(evts, m30)),
                }));

            // הוסף עסקים שעברו אישור אך אין להם events
            for (const b of businesses) {
                if (!byBusiness[b.id]) {
                    perBusiness.push({
                        business_id: b.id,
                        business_name: b.name,
                        owner_email: b.owner_email || '',
                        phone_numbers: Array.isArray(b.phone_numbers) ? b.phone_numbers : [],
                        view_count: b.view_count || 0,
                        image_count: imageCountFor(b),
                        promotion_emails_sent: promoEmailsFor(b),
                        contact_messages_count: contactByBusiness[b.id] || 0,
                        recommendations_count: recByBusiness[b.id] || 0,
                        favorites_count: favByBusiness[b.id] || 0,
                        phone_revealed: 0, phone_call: 0, whatsapp_click: 0, website_click: 0, contact_form_submit: 0, total: 0,
                        last_24h: { phone_revealed: 0, phone_call: 0, whatsapp_click: 0, website_click: 0, contact_form_submit: 0, total: 0 },
                        last_7d: { phone_revealed: 0, phone_call: 0, whatsapp_click: 0, website_click: 0, contact_form_submit: 0, total: 0 },
                        last_30d: { phone_revealed: 0, phone_call: 0, whatsapp_click: 0, website_click: 0, contact_form_submit: 0, total: 0 },
                    });
                }
            }

            return Response.json({ ...result, per_business: perBusiness });
        }

        // הוסף לתוצאה הבודדת
        if (businessId) {
            result.contact_messages_count = contactMessages.length;
            result.recommendations_count = recommendations.length;
            result.image_count = (Array.isArray(business?.image_urls) ? business.image_urls.length : 0) + (business?.temporary_image_url ? 1 : 0);
            result.promotion_emails_sent = promoEmailsFor(business);
        }

        return Response.json(result);
    } catch (error) {
        console.error('getBusinessAnalytics error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});