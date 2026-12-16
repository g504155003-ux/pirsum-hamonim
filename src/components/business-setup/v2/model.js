// Data and validation of part A of the new add-business flow (spec: pirsum-hamonim/docs/business-setup-v2.md, variant C).
// One plain object `form` holds every part A field; toPayload() turns it into the Business record shape
// (the same shape BusinessForm.buildSavePayload produces, so the rest of the site reads it unchanged).

export const REGIONS = ['ארצי', 'איזור ירושלים', 'מרכז', 'גוש דן', 'צפון', 'דרום'];
export const regionLabel = (r) => (r === 'ארצי' ? 'כל הארץ' : r);

// business kind (part A step 2). Stored in the existing `business_type` field: store → products, office/field → service
// (the page kind follows it, her call 13.12.2026). Office vs field is told apart by the address.
// remote (her call 16.12.2026) has no address and no service area: it is saved as 'ארצי', which is how the site already marks
// online / nationwide service (search, filters, the home page's online tab).
export const KINDS = [
  { id: 'store', title: 'חנות', sub: 'מוכרים מוצרים' },
  { id: 'office', title: 'משרד / קליניקה', sub: 'לקוחות מגיעים אליי' },
  { id: 'field', title: 'מגיעים ללקוח', sub: 'שירות בשטח' },
  { id: 'remote', title: 'שירות מרחוק', sub: 'אונליין, בטלפון או בזום' },
];
export const kindToType = (k) => (k === 'store' ? 'products' : k ? 'service' : null);

export const REFERRALS = ['גוגל', 'המלצה של חבר או לקוח', 'מייל או הודעה מעסק אחר', 'מודעה או פרסום', 'קבוצת וואטסאפ או קהילה', 'אחר'];

export const SHORT_MAX = 10;
export const SHORT_MIN = 3;
export const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;
export const plain = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const digits = (s) => String(s || '').replace(/\D/g, '');
export const phoneOk = (s) => /^0\d{8,9}$/.test(digits(s)) || /^972\d{8,9}$/.test(digits(s)) || /^1[5-9]00\d{6}$/.test(digits(s));

const splitAddress = (a) => {
  if (!a) return { city: '', street: '', number: '' };
  if (a.street !== undefined) return { city: a.city || '', street: a.street || '', number: a.number || '' };
  const parts = (a.address || '').trim().split(/\s+/);
  const last = parts[parts.length - 1];
  if (parts.length > 1 && /^\d+\D*$/.test(last)) return { city: a.city || '', street: parts.slice(0, -1).join(' '), number: last };
  return { city: a.city || '', street: a.address || '', number: '' };
};

export function fromBusiness(b, kept = {}) {
  const addr = splitAddress((b?.addresses || [])[0]);
  const locs = b?.locations || [];
  const kind = kept.kind || (b?.business_type === 'products' ? 'store' : b?.business_type === 'service' ? (addr.city ? 'office' : (locs.length ? 'field' : null)) : null);
  const areas = locs.filter((l) => l !== addr.city);
  const referral = b?.referral_source || '';
  const known = REFERRALS.includes(referral) && referral !== 'אחר';
  return {
    name: b?.name || '',
    phones: (b?.phone_numbers?.length ? b.phone_numbers : [{ number: '', has_whatsapp: true }]).map((p) => (typeof p === 'string' ? { number: p, has_whatsapp: false } : { number: p.number || '', has_whatsapp: !!p.has_whatsapp })),
    description: b?.description || '',
    detailed_description: b?.detailed_description || '',
    main_category: b?.main_category || '',
    sub_category: b?.sub_category || '',
    categories: b?.categories || [],
    kind,
    city: addr.city,
    street: addr.street,
    number: addr.number,
    extra: kept.extra ?? ((kind === 'store' || kind === 'office') && areas.length > 0), // store: ships too · office: home visits too
    areas,
    communities: b?.communities || [],
    logo_url: b?.logo_url || '',
    image_urls: b?.image_urls || [],
    pdf_files: b?.pdf_files || [],
    business_video_url: b?.business_video_url || '',
    referral: known ? referral : referral ? 'אחר' : '',
    referral_other: known ? '' : referral.replace(/^אחר:\s*/, ''),
    accept_contact_from_website: b?.accept_contact_from_website ?? true,
  };
}

export function toPayload(f) {
  const hasAddress = f.kind === 'store' || f.kind === 'office';
  const areas = f.kind === 'remote' ? ['ארצי'] : hasAddress && !f.extra ? [] : f.areas;
  const locations = [...new Set([...(hasAddress && f.city ? [f.city] : []), ...areas])];
  const street = (f.street || '').trim();
  return {
    name: f.name.trim(),
    description: f.description.trim(),
    detailed_description: f.detailed_description,
    phone_numbers: f.phones.filter((p) => p.number && p.number.trim()).map((p) => ({ number: p.number.trim(), has_whatsapp: !!p.has_whatsapp })),
    main_category: f.main_category,
    sub_category: f.sub_category,
    categories: f.categories,
    business_type: kindToType(f.kind),
    locations,
    addresses: hasAddress && f.city && street ? [{ city: f.city, address: f.number?.trim() ? `${street} ${f.number.trim()}` : street }] : [],
    communities: f.communities,
    logo_url: f.logo_url || null,
    image_urls: f.image_urls,
    pdf_files: f.pdf_files,
    business_video_url: f.business_video_url || null,
    referral_source: f.referral === 'אחר' ? (f.referral_other.trim() ? `אחר: ${f.referral_other.trim()}` : 'אחר') : f.referral,
    accept_contact_from_website: f.accept_contact_from_website,
  };
}

// ---------- checklist rows per step ----------
// A row is done only when the field is valid, not merely non-empty. `tried` turns empty rows orange (missing).

const row = (key, label, ok, sub, { partial, target, tried, current } = {}) => ({
  key, label, target: target || key,
  state: ok ? 'done' : partial ? 'partial' : tried ? 'missing' : current ? 'current' : 'todo',
  sub: ok ? sub : partial || (tried ? 'חסר' : current ? 'ממלאים עכשיו' : 'עוד לא מולא'),
});

export function step1Rows(f, opt = {}) {
  const w = words(f.description);
  const firstPhone = f.phones[0]?.number || '';
  const dw = words(plain(f.detailed_description));
  return [
    row('name', 'שם העסק', f.name.trim().length >= 2, f.name.trim(), { ...opt, target: 'f-name', current: opt.focus === 'name' }),
    row('phone', 'טלפון', phoneOk(firstPhone), `${firstPhone}${f.phones[0]?.has_whatsapp ? ' · וואטסאפ' : ''}`,
      { ...opt, target: 'f-phone', current: opt.focus === 'phone', partial: firstPhone && !phoneOk(firstPhone) ? 'מספר לא תקין' : null }),
    row('description', 'תיאור קצר', w >= SHORT_MIN && w <= SHORT_MAX, `${w} מתוך ${SHORT_MAX} מילים`,
      { ...opt, target: 'f-desc', current: opt.focus === 'description', partial: w > 0 && w < SHORT_MIN ? `${w} מילים · עוד ${SHORT_MIN - w} לפחות` : null }),
    row('detailed', 'תיאור מפורט', dw >= 8, `מוכן · ${dw} מילים`,
      { ...opt, target: 'f-detailed', current: opt.focus === 'detailed', partial: dw > 0 && dw < 8 ? `${dw} מילים · עוד קצת` : null }),
  ];
}

export function step2Rows(f, opt = {}) {
  const subs = f.categories.filter((c) => c === f.sub_category || (opt.subNames || []).includes(c));
  const rows = [
    row('main', 'תחום ראשי', !!f.main_category, f.main_category, { ...opt, target: 'f-category' }),
    row('sub', 'תת-תחום', !!f.sub_category, subs.length > 1 ? `נבחרו ${subs.length}` : f.sub_category, { ...opt, target: 'f-category' }),
    row('kind', 'סוג העסק', !!f.kind, KINDS.find((k) => k.id === f.kind)?.title, { ...opt, target: 'f-kind' }),
  ];
  if (f.kind === 'field') {
    rows.push(row('areas', 'אזורי שירות', f.areas.length > 0, f.areas.map(regionLabel).join(', '), { ...opt, target: 'f-areas' }));
  } else if (f.kind !== 'remote') {
    rows.push(row('city', 'עיר', !!f.city, f.city, { ...opt, target: 'f-city' }));
    rows.push(row('street', 'רחוב ומספר', !!f.street?.trim(), `${f.street || ''} ${f.number || ''}`.trim(), { ...opt, target: 'f-street' }));
  }
  return rows;
}

export function step3Rows(f, opt = {}) {
  return [
    row('s1', 'שלב 1 · העסק', step1Rows(f).every((r) => r.state === 'done'), '4 מתוך 4', { ...opt, target: null }),
    row('s2', 'שלב 2 · תחום ומיקום', step2Rows(f, opt).every((r) => r.state === 'done'), 'הכול מולא', { ...opt, target: null }),
    row('referral', 'איך הגעתם אלינו', !!f.referral && (f.referral !== 'אחר' || !!f.referral_other.trim()), f.referral === 'אחר' ? `אחר: ${f.referral_other}` : f.referral, { ...opt, target: 'f-referral' }),
    row('consent', 'אישור התקנון', !!opt.consent, 'חובה', { ...opt, target: 'f-consent' }),
  ];
}

export const allDone = (rows) => rows.every((r) => r.state === 'done');
