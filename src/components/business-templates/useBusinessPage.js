import { pageImagesOf } from '@/lib/topicCovers';
import { getPublicRecommendations } from '@/lib/publicRecommendations';
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { recordViewCount } from '@/functions/recordViewCount';
import { notifyContactMessage } from '@/functions/notifyContactMessage';
import { getOpenStatus, hasOpeningHours, normalizeOpeningHours, DAYS } from '@/lib/openingHoursUtils';
import { businessIconUrl } from '@/lib/categoryIcons';
import { demoBusiness, demoDeals, demoProducts, demoReviews } from './demoData';

// Everything the four new business templates need, derived once.
// Rule of the templates: anything the owner didn't fill is simply absent here (null / empty array),
// so each section can hide itself.

export const trackEvent = (businessId, eventType) => {
  base44.entities.BusinessAnalyticsEvent.create({
    business_id: businessId,
    event_type: eventType,
    source: 'business_page',
    timestamp: new Date().toISOString(),
  }).catch(() => {});
};

const WA_TEXT = encodeURIComponent("היי, הגעתי לעסק שלך דרך אתר 'פרסום המונים' (נא לא לערוך הודעה זו)\n\n");

export function whatsappHref(number) {
  const clean = String(number || '').replace(/\D/g, '');
  const intl = clean.startsWith('0') ? '972' + clean.substring(1) : clean;
  return `https://wa.me/${intl}?text=${WA_TEXT}`;
}

const EMPTY = [];
const filled = (s) => typeof s === 'string' && s.trim().length > 0;
const items = (arr) => (Array.isArray(arr) ? arr.filter((x) => x && filled(x.title)) : []);

// Same merge the classic page uses: pending (unapproved) edits are shown on top of the record
function withPendingChanges(business) {
  if (!business?.has_pending_changes || !business.pending_changes) return { ...business };
  let changes = {};
  try {
    changes = typeof business.pending_changes === 'string' ? JSON.parse(business.pending_changes) : business.pending_changes;
    if (changes && typeof changes === 'object') {
      delete changes.id;
      delete changes.created_by_id;
    }
  } catch {
    changes = {};
  }
  return { ...business, ...changes };
}

// Groups consecutive days with identical hours: [{ label: 'א׳–ה׳', text: '09:00 – 18:00' }, ...]
const SHORT = { sunday: 'א׳', monday: 'ב׳', tuesday: 'ג׳', wednesday: 'ד׳', thursday: 'ה׳', friday: 'ו׳', saturday: 'שבת' };
function groupHours(oh) {
  const text = (ranges) => (ranges.length ? ranges.map((r) => `${r.open} – ${r.close}`).join(', ') : 'סגור');
  const rows = [];
  DAYS.forEach(({ key }) => {
    const t = text(oh[key] || []);
    const last = rows[rows.length - 1];
    if (last && last.text === t) last.keys.push(key);
    else rows.push({ keys: [key], text: t });
  });
  return rows.map((r) => ({
    label: r.keys.length > 1 ? `${SHORT[r.keys[0]]}–${SHORT[r.keys[r.keys.length - 1]]}` : SHORT[r.keys[0]],
    text: r.text,
    closed: r.text === 'סגור',
  }));
}

function relativeDate(iso) {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  if (days < 1) return 'היום';
  if (days < 7) return days === 1 ? 'אתמול' : `לפני ${days} ימים`;
  if (days < 30) return Math.floor(days / 7) === 1 ? 'לפני שבוע' : `לפני ${Math.floor(days / 7)} שבועות`;
  if (days < 365) return Math.floor(days / 30) === 1 ? 'לפני חודש' : `לפני ${Math.floor(days / 30)} חודשים`;
  return 'לפני יותר משנה';
}

// Pending (not yet approved) edits are shown only to the owner and to admins — the public sees the approved record
// demo: null | '1' | 'offer' (see demoData.js) — sample content, nothing is read from or written to the DB for it.
// 'fill' (the add-business previews only, her call 13.12.2026): the owner's own data, and only the sections they skipped
// get sample content. Never used on the published page.
const SAMPLE_LISTS = ['audience_points', 'advantages', 'process_steps'];
function fillMissing(base) {
  const sample = demoBusiness(base, '1');
  const out = { ...base };
  SAMPLE_LISTS.forEach((k) => { if (!items(base[k]).length) out[k] = sample[k]; });
  return out;
}

export function useBusinessPage(business, viewer, demo = null) {
  const canSeePending = !!viewer && (viewer.role === 'admin' || viewer.email === business?.owner_email || viewer.email === business?.created_by);
  const b = useMemo(() => {
    const base = canSeePending ? withPendingChanges(business) : { ...business };
    if (demo === 'fill') return fillMissing(base);
    return demo ? demoBusiness(base, demo) : base;
  }, [business, canSeePending, demo]);
  const id = business?.id;

  const { data: reviewsData } = useQuery({
    queryKey: ['tpl-reviews', id],
    enabled: !!id,
    queryFn: async () => {
      const all = await getPublicRecommendations({ business_id: id, both_approved: true });
      return (all || []).filter((r) => r.business_owner_approved && r.admin_approved);
    },
  });

  const demoRev = useMemo(() => (demo && demo !== 'fill' ? demoReviews() : null), [demo]);
  const reviews = demoRev || reviewsData || EMPTY;

  // every active deal that is running now, newest first
  const { data: dealsData = EMPTY } = useQuery({
    queryKey: ['tpl-deal', id],
    enabled: !!id,
    queryFn: async () => {
      const all = await base44.entities.Deal.filter({ business_id: id, is_active: true }, '-created_date');
      const now = Date.now();
      return (all || []).filter((d) => (!d.ends_at || new Date(d.ends_at).getTime() > now) && (!d.starts_at || new Date(d.starts_at).getTime() <= now));
    },
  });
  const demoDl = useMemo(() => (demo === 'fill' ? (dealsData.length ? null : demoDeals('1', business)) : demo ? demoDeals(demo, business) : null), [demo, business, dealsData]);
  const deals = demoDl || dealsData;
  // the classic page's temporary "special offer" (image or PDF with an expiry date) fills the deal slot when there's no deal
  const tempDeal = useMemo(() => {
    const url = b.temporary_image_url;
    if (!url || !b.temporary_image_expiry_date || new Date(b.temporary_image_expiry_date) <= new Date()) return null;
    const pdf = url.toLowerCase().includes('pdf');
    return { id: null, temp: true, kind: 'deal', title: 'מבצע מיוחד', image_url: pdf ? null : url, pdf_url: pdf ? url : null, file_url: url, ends_at: b.temporary_image_expiry_date };
  }, [b.temporary_image_url, b.temporary_image_expiry_date]);
  const deal = deals[0] || tempDeal;
  // Product templates show two different items: the countdown banner takes the newest deal with an end date,
  // "מה חדש אצלנו" the newest other one (preferably without an end date) — never the same deal twice
  const countdownDeal = deals.find((d) => d.ends_at) || null;
  const others = deals.filter((d) => d !== countdownDeal);
  const newsDeal = others.find((d) => !d.ends_at) || others[0] || tempDeal;

  const { data: productsData = EMPTY } = useQuery({
    queryKey: ['tpl-products', id],
    enabled: !!id,
    queryFn: async () => {
      const all = await base44.entities.Product.filter({ business_id: id, is_active: true }, 'sort_order');
      return all || [];
    },
  });

  const demoProd = useMemo(() => (demo === 'fill' ? (productsData.length ? null : demoProducts(business)) : demo ? demoProducts(business) : null), [demo, business, productsData]);
  const products = demoProd || productsData;

  // View counting — identical to the classic page (not in demo mode)
  useEffect(() => {
    if (!id || demo) return;
    (async () => {
      try {
        const stored = JSON.parse(localStorage.getItem('owned_business_ids') || '[]');
        if (stored.includes(id)) return;
      } catch (_) {}
      let fingerprint = null;
      try {
        const FingerprintJS = await import('@fingerprintjs/fingerprintjs');
        fingerprint = (await (await FingerprintJS.load()).get()).visitorId;
      } catch (_) {}
      try { await recordViewCount({ businessId: id, fingerprint }); } catch (_) {}
    })();
  }, [id, demo]);

  const images = pageImagesOf(b);
  const phones = (b.phone_numbers || [])
    .map((p) => (typeof p === 'string' ? { number: p, has_whatsapp: false } : p))
    .filter((p) => filled(p?.number));
  const whatsapp = phones.find((p) => p.has_whatsapp) || null;
  // catalog extras (cover, highlights, pages) live in pdf_details, matched by url
  const pdfExtra = Object.fromEntries((b.pdf_details || []).filter((d) => d?.url).map((d) => [d.url, d]));
  const pdfs = (b.pdf_files || []).filter((f) => f?.url && !f.hidden).map((f) => {
    const x = pdfExtra[f.url] || {};
    return { ...f, cover: x.cover_url || null, description: filled(x.description) ? x.description.trim() : null, highlights: (x.highlights || []).filter(filled), pages: x.page_count || null };
  });
  const addresses = (b.addresses || []).filter((a) => filled(a?.address) || filled(a?.city));
  // the city is added when the address line doesn't already name it (also so the map finds the right place)
  const addressText = (a) => {
    if (!a) return null;
    if (!filled(a.address)) return [a.street, a.number, a.city].filter(Boolean).join(' ');
    return filled(a.city) && !a.address.includes(a.city.trim()) ? `${a.address.trim()}, ${a.city.trim()}` : a.address;
  };
  const hasHours = hasOpeningHours(b);
  const oh = hasHours ? normalizeOpeningHours(b.opening_hours) : null;
  const ratings = reviews.map((r) => Number(r.rating) || 0).filter(Boolean);
  const avg = ratings.length ? ratings.reduce((a, c) => a + c, 0) / ratings.length : 0;
  const years = b.founded_year ? new Date().getFullYear() - Number(b.founded_year) : null;
  const serviceArea = (b.locations || []).filter(filled);

  return {
    b,
    id,
    demo,
    name: b.name,
    description: filled(b.description) ? b.description : null,
    detailsHtml: filled(b.detailed_description) ? b.detailed_description : null,
    logo: filled(b.logo_url) ? b.logo_url : null,
    logoIcon: filled(b.logo_url) ? null : businessIconUrl(b),
    images,
    video: filled(b.business_video_url) ? b.business_video_url : null,
    category: filled(b.sub_category) ? b.sub_category : filled(b.main_category) ? b.main_category : null,
    tags: (b.categories || []).filter(filled),
    serviceArea: serviceArea.length ? serviceArea.join(', ').replace('ארצי', 'כל הארץ') : null,
    city: addresses[0]?.city || null,
    years: years && years > 0 ? years : null,
    phones,
    whatsapp,
    email: filled(b.public_email) ? b.public_email : null,
    website: filled(b.website_url) ? b.website_url : null,
    addresses: addresses.map(addressText),
    acceptsContact: !!b.accept_contact_from_website,
    hours: oh ? groupHours(oh) : [],
    openStatus: oh ? getOpenStatus(oh) : null,
    todayHours: oh ? (oh[DAYS[new Date().getDay()].key] || []).map((r) => `${r.open} – ${r.close}`).join(', ') : null,
    audience: items(b.audience_points),
    advantages: items(b.advantages),
    steps: items(b.process_steps),
    pdfs,
    deal,
    countdownDeal,
    newsDeal,
    products,
    rawReviews: reviews,
    reviews: reviews.map((r) => ({ id: r.id, name: r.display_name || 'לקוח/ה', rating: Number(r.rating) || 5, text: r.comment, meta: relativeDate(r.created_date), verified: true })),
    ratings,
    avg,
  };
}

// Lead form → ContactMessage (same record + notification the classic page creates)
export async function submitLead(page, { name, email, phone, subject, message, consent }) {
  const body = [message, phone ? `טלפון: ${phone}` : null].filter(Boolean).join('\n');
  await base44.entities.ContactMessage.create({
    business_id: page.id,
    business_name: page.name,
    business_owner_email: page.b.owner_email || '',
    sender_name: name,
    sender_email: email,
    sender_phone: phone || null,
    subject: subject || null,
    marketing_consent: !!consent,
    message: body || subject || '—',
    status: 'pending',
    sent_date: new Date().toISOString(),
  });
  try {
    await notifyContactMessage({ source: 'business_page', business_name: page.name, sender_name: name, sender_email: email, message: body });
  } catch (_) {}
  trackEvent(page.id, 'contact_form_submit');
}