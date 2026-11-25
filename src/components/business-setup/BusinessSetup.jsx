import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, Copy, Crown, ExternalLink, Eye, LayoutTemplate, Loader2, Mail, MessageCircle, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Button, Badge } from '@/components/ds';
import { Field, Text, Area, ItemsEditor, ImageUpload, ShowRule, inputCls } from '@/components/page-editor/fields';
import { DealsEditor, ProductsEditor } from '@/components/page-editor/RecordsEditors';
import { useCommunities, registerCommunities } from '@/lib/communities';
import TagPicker from '@/components/ds/TagPicker';
import BusinessForm from '@/components/BusinessForm';
import SetupCelebrate from './SetupCelebrate';

// The 8-step business setup (her order, 21.11.2026) — used to add a new business (inside NewBusinessWizard)
// and to edit an existing one (BusinessPageEditor). The classic details form (BusinessForm) stays the source of
// its own fields and is mounted once, showing only the cards of the current step.

export const SETUP_STEPS = [
  { n: 1, title: 'פרטי העסק', sub: 'מי אתם ואיך פונים אליכם' },
  { n: 2, title: 'תחום, מיקום וקהילה', sub: 'כדי שהלקוחות הנכונים יגלו אתכם' },
  { n: 3, title: 'תמונות, סרטון ולוגו', sub: 'הרושם הראשון של העסק' },
  { n: 4, title: 'בחירת תבנית לעמוד העסק', sub: 'איזה דף מתאים לעסק שלכם?', isNew: true },
  { n: 5, title: 'תוכן תדמיתי / מוצרים', sub: 'מה מיוחד בכם ומה אתם מציעים', isNew: true },
  { n: 6, title: 'מה חדש ללקוחות', sub: 'מבצע או בשורה שכדאי לגלות', isNew: true },
  { n: 7, title: 'עיצוב ותצוגה מקדימה', sub: 'איך הדף ייראה', isNew: true },
  { n: 8, title: 'סיום והנעה לקידום', sub: 'מפרסמים ומתחילים לקבל פניות' },
];

const PAGE_FIELDS = ['page_template', 'business_type', 'communities', 'logo_url', 'founded_year', 'public_email', 'audience_points', 'advantages', 'process_steps', 'pdf_details'];

// cards of the classic form shown in each step
const FORM_SECTIONS = { 1: ['basic', 'contact'], 2: ['category', 'locations', 'addresses'], 3: ['images', 'video'], 5: ['pdfs'], 6: ['promo'] };

const KINDS = [
  { id: 'basic', title: 'דף עסק בסיסי', text: 'כל הפרטים החשובים בדף אחד מסודר: תיאור, תמונות, יצירת קשר והמלצות.', thumb: null, setup: 2 },
  { id: 'image', title: 'מיניסייט תדמיתי', text: 'לעסק שנותן שירות: מי אתם, למי זה מתאים, איך עובדים ולמה לבחור בכם.', thumb: '/ds/templates/sA.jpg', setup: 5, premium: true },
  { id: 'sales', title: 'מיניסייט מכירתי', text: 'לעסק שמוכר: מוצרים עם מחירים, מבצעים וכפתור הזמנה בולט.', thumb: '/ds/templates/pA.jpg', setup: 6, premium: true },
];

const TEMPLATES = {
  image: [
    { id: 'service_a', name: 'תדמיתי · מפוצל', text: 'טקסט ולוגו מימין, תמונה גבוהה משמאל', thumb: '/ds/templates/sA.jpg' },
    { id: 'service_b', name: 'תדמיתי · תמונה רחבה', text: 'באנר רחב עם הלוגו במרכז', thumb: '/ds/templates/sB.jpg' },
  ],
  sales: [
    { id: 'products_a', name: 'מכירתי · באנר ומוצרים', text: 'באנר רחב, גריד מוצרים ופרטי קשר צמודים', thumb: '/ds/templates/pA.jpg' },
    { id: 'products_b', name: 'מכירתי · תמונה ומוצר מומלץ', text: 'תמונה גדולה ומוצר מומלץ בכרטיס כחול', thumb: '/ds/templates/pB.jpg' },
  ],
};

export const kindOf = (pd) => {
  if (pd?.page_template === 'classic') return 'basic';
  if (pd?.business_type === 'products' || pd?.page_template?.startsWith('products')) return 'sales';
  if (pd?.business_type === 'service' || pd?.page_template?.startsWith('service')) return 'image';
  return null;
};

const parsePending = (b) => {
  if (!b?.has_pending_changes || !b.pending_changes) return {};
  try { return typeof b.pending_changes === 'string' ? JSON.parse(b.pending_changes) : b.pending_changes; } catch { return {}; }
};

const cleanPage = (pd) => {
  const data = { ...pd, founded_year: pd.founded_year ? Number(pd.founded_year) : null };
  ['audience_points', 'advantages', 'process_steps'].forEach((k) => { data[k] = (data[k] || []).filter((x) => x?.title?.trim()); });
  return data;
};

const NewTag = () => <Badge className="shrink-0">חדש</Badge>;

// ---------- stepper ----------

// hide: steps not shown (a new business sees 4–7 only after choosing to upgrade to a landing page); numbers follow what's shown
export function SetupStepper({ current, reached = 8, skip = [], hide = [], onGo, showNew }) {
  // phones: the row scrolls sideways, so the current step is brought into view (only the row moves, not the page)
  const rowRef = useRef(null);
  useEffect(() => {
    const row = rowRef.current;
    const el = row?.querySelector('[aria-current="step"]');
    if (!el || row.scrollWidth <= row.clientWidth) return;
    const r = el.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    row.scrollBy({ left: r.left + r.width / 2 - (box.left + box.width / 2), behavior: 'smooth' });
  }, [current]);
  return (
    <nav aria-label="שלבי הדף" className="ds-root">
      <ol ref={rowRef} className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {SETUP_STEPS.filter((s) => !hide.includes(s.n)).map((s, i) => {
          const skipped = skip.includes(s.n);
          const active = s.n === current;
          const done = s.n < current && !skipped;
          const can = !!onGo && s.n <= reached && !skipped && !active;
          return (
            <li key={s.n} className="shrink-0">
              <button
                type="button"
                disabled={!can}
                onClick={() => can && onGo(s.n)}
                aria-current={active ? 'step' : undefined}
                title={skipped ? 'לא נדרש בדף עסק בסיסי' : s.sub}
                className={cn(
                  'flex h-11 items-center gap-2 rounded-full border pe-4 ps-1.5 text-[14px] font-bold transition-colors',
                  active ? 'border-[var(--ds-blue)] bg-[var(--ds-blue)] text-white'
                    : skipped ? 'border-dashed border-[var(--ds-border-soft)] bg-transparent text-[var(--ds-ink-muted)] opacity-60'
                      : done ? 'border-[rgba(79,191,38,0.45)] bg-white text-[var(--ds-blue)]'
                        : 'border-[var(--ds-border-soft)] bg-white text-[var(--ds-ink-subtle)]',
                  can && 'hover:border-[var(--ds-blue)]',
                )}
              >
                <span className={cn('flex h-8 w-8 items-center justify-center rounded-full text-[14px]',
                  active ? 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]' : done ? 'bg-[var(--ds-green)] text-white' : 'bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]')}>
                  {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
                </span>
                <span className="whitespace-nowrap">{s.title}</span>
                {showNew && s.isNew && <NewTag />}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepHead({ n, showNew }) {
  const s = SETUP_STEPS[n - 1];
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--ds-yellow)] text-[22px] font-black text-[var(--ds-blue)]">{n}</span>
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2 text-[24px] font-black leading-tight text-[var(--ds-blue)] lg:text-[30px]">{s.title}{showNew && s.isNew && <NewTag />}</h2>
        <p className="ds-sm mt-1 text-[var(--ds-ink-subtle)]">{s.sub}</p>
      </div>
    </div>
  );
}

function Block({ title, isNew, hint, children }) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--ds-r-lg)] border border-[var(--ds-border-soft)] bg-white p-5 lg:p-6">
      <div className="flex flex-col gap-1">
        <h3 className="flex flex-wrap items-center gap-2 text-[18px] font-black text-[var(--ds-blue)]">{title}{isNew && <NewTag />}</h3>
        {hint && <ShowRule>{hint}</ShowRule>}
      </div>
      {children}
    </section>
  );
}

// ---------- the setup ----------

/**
 * mode 'new': step / setStep come from NewBusinessWizard. onSubmitDetails(payload, formDraftId) runs after step 2
 *   (creates the draft + email verification), persist(data) saves steps 3–7 into the draft, onSetupDone() opens step 8 (plans).
 * mode 'edit': free navigation, a sticky save bar, and step 8 is the summary + promotion.
 */
export default function BusinessSetup({ mode = 'edit', business, user, isAdmin, step: stepProp, setStep: setStepProp, onSubmitDetails, persist, onSetupDone, onSaved, onCancel }) {
  const isNewMode = mode === 'new';
  const [ownStep, setOwnStep] = useState(() => Number(new URLSearchParams(window.location.search).get('step')) || 1);
  const step = isNewMode ? stepProp : ownStep;
  const setStep = isNewMode ? setStepProp : setOwnStep;
  const communityOptions = useCommunities();
  const formRef = useRef(null);
  const [fd, setFd] = useState({}); // live copy of the classic form's data (for the catalog list + checklist)
  const pending = useMemo(() => parsePending(business), [business]);
  const pageKey = isNewMode && business?.id ? `businessSetupPage:${business.id}` : null;
  const [pd, setPd] = useState(() => {
    let kept = {};
    try { kept = (pageKey && JSON.parse(localStorage.getItem(pageKey) || '{}')) || {}; } catch (_) {}
    const src = { ...(business || {}), ...pending, ...kept };
    return Object.fromEntries(PAGE_FIELDS.map((k) => [k, src[k] ?? (['communities', 'audience_points', 'advantages', 'process_steps', 'pdf_details'].includes(k) ? [] : null)]));
  });
  // new business: keep the page choices per draft (they're saved again on every step)
  useEffect(() => { if (pageKey) { try { localStorage.setItem(pageKey, JSON.stringify(pd)); } catch (_) {} } }, [pd, pageKey]);
  const [consent, setConsent] = useState(!!business?.id);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [copied, setCopied] = useState(false);
  // new business: after step 3 a celebration screen offers the landing-page upgrade (steps 4–7) or finishing now
  const [celebrate, setCelebrate] = useState(false);
  const [upgraded, setUpgraded] = useState(() => !isNewMode || (stepProp || 1) >= 4);
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoErr, setLogoErr] = useState(null);

  // AI logo (was in the images card): goes straight into the logo field
  const generateLogo = async () => {
    setLogoErr(null);
    if (!fd.name?.trim()) { setLogoErr('כדי ליצור לוגו צריך קודם למלא את שם העסק בשלב 1.'); return; }
    setLogoBusy(true);
    try {
      const res = await base44.functions.invoke('generateBusinessLogo', { name: fd.name, description: fd.description });
      if (!res.data?.url) throw new Error('no url');
      set('logo_url')(res.data.url);
    } catch (_) {
      setLogoErr('יצירת הלוגו לא הצליחה. נסו שוב בעוד רגע.');
    } finally {
      setLogoBusy(false);
    }
  };

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setMsg(null); }, [step]);

  const set = (k) => (v) => setPd((x) => ({ ...x, [k]: v }));
  const kind = kindOf(pd) || (isNewMode ? null : 'basic');
  const skip = kind === 'basic' ? [5] : [];
  const showNew = !isNewMode; // existing businesses: point out what they can fill now
  const pageUrl = business?.id ? createBusinessUrl(business.id, business.name || fd.name || '') : null;

  const setKind = (k) => setPd((x) => (
    k === 'basic' ? { ...x, page_template: 'classic', business_type: null }
      : k === 'image' ? { ...x, business_type: 'service', page_template: x.page_template?.startsWith('service') ? x.page_template : 'service_a' }
        : { ...x, business_type: 'products', page_template: x.page_template?.startsWith('products') ? x.page_template : 'products_a' }
  ));

  const fullPayload = () => ({ ...(formRef.current?.getPayload() || {}), ...cleanPage(pd), business_type: pd.business_type || null });

  // ---- edit mode: one save for everything (pending approval on an active business, like before) ----
  const saveEdit = async () => {
    setBusy(true); setMsg(null);
    try {
      const nameErr = await formRef.current?.checkName();
      if (nameErr) { setMsg({ ok: false, text: nameErr }); setStep(1); return; }
      const data = fullPayload();
      await registerCommunities(data.communities, communityOptions);
      if (business.is_active && !isAdmin) {
        await base44.functions.invoke('updateOwnBusiness', { businessId: business.id, data: { has_pending_changes: true, pending_changes: JSON.stringify({ ...pending, ...data }) } });
        try {
          const { getAdminNotificationEmails } = await import('@/lib/adminRecipients');
          const html = `<div dir="rtl"><h3>בעל עסק עדכן את דף העסק וממתין לאישור</h3><p><strong>שם העסק:</strong> ${business.name}</p><p><strong>בעל העסק:</strong> ${business.created_by || ''}</p><p>השינויים שמורים ומחכים לאישור. העסק ממשיך להיות מוצג עם הפרטים הקיימים עד האישור.</p></div>`;
          for (const to of await getAdminNotificationEmails()) {
            await sendEmailViaResend({ to, subject: `דף עסק עודכן וממתין לאישור: ${business.name}`, html, from_name: 'מערכת מ׳חדש', raw_html: true }).catch(() => {});
          }
        } catch (_) {}
        setMsg({ ok: true, text: 'השינויים נשמרו ומחכים לאישור המערכת. עד האישור הדף ממשיך להיות מוצג כמו שהוא.' });
      } else {
        if (isAdmin) { data.has_pending_changes = false; data.pending_changes = null; }
        await base44.functions.invoke('updateOwnBusiness', { businessId: business.id, data });
        setMsg({ ok: true, text: 'השינויים נשמרו בהצלחה.' });
      }
      onSaved?.();
    } catch (e) {
      setMsg({ ok: false, text: 'השמירה נכשלה: ' + (e.message || '') });
    } finally {
      setBusy(false);
    }
  };

  // ---- navigation ----
  const nextOf = (n) => (n + 1 === 5 && kind === 'basic' ? 6 : n + 1);
  const prevOf = (n) => (n - 1 === 5 && kind === 'basic' ? 4 : n - 1);

  const next = async () => {
    setMsg(null);
    if (step === 4 && (!kind || (isNewMode && kind === 'basic'))) { setMsg({ ok: false, text: 'בחרו איזה דף מתאים לעסק שלכם' }); return; }
    if (!isNewMode) { setStep(nextOf(step)); return; }
    setBusy(true);
    try {
      if (step === 2) {
        if (!consent) { setMsg({ ok: false, text: 'יש לאשר את מדיניות הפרטיות והתקנון כדי להמשיך' }); return; }
        const nameErr = await formRef.current?.checkName();
        if (nameErr) { setMsg({ ok: false, text: nameErr }); return; }
        await registerCommunities(pd.communities, communityOptions);
        const payload = fullPayload();
        await onSubmitDetails(payload, formRef.current?.getDraftId());
        return; // the wizard moves on (email verification, then step 3)
      }
      if (step >= 3) {
        const payload = fullPayload();
        await persist(payload);
        if (step === 7) { onSetupDone(7); return; }
        if (step === 3 && !upgraded) { setCelebrate(true); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      }
      setStep(nextOf(step));
    } catch (e) {
      const gone = /not found/i.test(e?.message || '');
      setMsg({ ok: false, text: gone ? 'הטיוטה הזו כבר לא קיימת במערכת. רעננו את הדף כדי להתחיל מחדש.' : 'השמירה נכשלה: ' + (e.message || '') });
    } finally {
      setBusy(false);
    }
  };

  const openPreview = async (tpl) => {
    if (!pageUrl) return;
    const win = window.open('about:blank', '_blank'); // opened on the click so it isn't blocked
    try { if (isNewMode) await persist(fullPayload()); } catch (_) {}
    if (win) win.location.href = `${pageUrl}${tpl && tpl !== 'classic' ? `?template=${tpl}` : ''}`;
  };

  const upgradeNow = () => { setUpgraded(true); setCelebrate(false); setStep(4); };
  const finishNow = async () => {
    setBusy(true); setMsg(null);
    try {
      const basic = { page_template: 'classic', business_type: null };
      setPd((x) => ({ ...x, ...basic }));
      await persist({ ...fullPayload(), ...basic });
      onSetupDone(3);
    } catch (e) {
      setMsg({ ok: false, text: 'השמירה נכשלה: ' + (e.message || '') });
    } finally {
      setBusy(false);
    }
  };

  const pdfs = (fd.pdf_files || []).filter((f) => f?.url && !f.hidden);
  const detail = (url) => (pd.pdf_details || []).find((d) => d.url === url) || { url, highlights: [] };
  const setDetail = (url, patch) => set('pdf_details')([...(pd.pdf_details || []).filter((d) => d.url !== url), { ...detail(url), ...patch }]);

  const canGoTo = isNewMode ? (business?.id ? 7 : Math.min(step, 2)) : 8;

  return (
    <div dir="rtl" className="ds-root flex flex-col gap-6">
      {showNew && (
        <div className="flex items-start gap-3 rounded-[var(--ds-r-lg)] border border-[rgba(251,196,3,0.6)] bg-[#fffbeb] p-4">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#c79a00]" />
          <p className="ds-sm text-[var(--ds-blue)]"><b>חדש בדף העסק:</b> אפשר עכשיו לבחור סוג דף, להוסיף לוגו וקהילות, תוכן תדמיתי, מוצרים, מבצעים ועיצוב. כל מה שחדש מסומן בתווית <Badge>חדש</Badge></p>
        </div>
      )}

      {!celebrate && <SetupStepper current={step} reached={upgraded ? canGoTo : Math.min(canGoTo, 3)} skip={skip} hide={upgraded ? [] : [4, 5, 6, 7, 8]} onGo={(n) => setStep(n)} showNew={showNew} />}

      {celebrate && <SetupCelebrate busy={busy} error={msg?.ok === false ? msg.text : null} onUpgrade={upgradeNow} onFinish={finishNow} />}

      {/* stays mounted under the celebration (it holds the classic form's data) */}
      <div className={cn('flex flex-col gap-6 rounded-[var(--ds-r-xl)] bg-[var(--ds-surface-cream)] p-4 max-sm:-mx-4 max-sm:rounded-none max-sm:px-4 max-sm:py-5 sm:p-6 lg:p-8', celebrate && 'hidden')}>
        <StepHead n={step} showNew={showNew} />

        {/* 4 · page type */}
        {step === 4 && (
          <div className="grid gap-4 md:grid-cols-2">
            {KINDS.filter((k) => k.id !== 'basic').map((k) => { // the basic page is the "finish now" path after step 3
              const on = kind === k.id;
              return (
                <button key={k.id} type="button" onClick={() => setKind(k.id)} aria-pressed={on}
                  className={cn('relative flex flex-col overflow-hidden rounded-[var(--ds-r-lg)] border-2 bg-white text-start transition-all', on ? 'border-[var(--ds-blue)] shadow-[0_10px_30px_rgba(17,69,122,0.18)]' : 'border-transparent shadow-[0_4px_14px_rgba(17,69,122,0.08)] hover:border-[var(--ds-border-soft)]')}>
                  {k.thumb
                    ? <img src={k.thumb} alt="" className="aspect-[4/3] w-full object-cover object-top" />
                    : <div className="flex aspect-[4/3] w-full items-center justify-center bg-[var(--ds-surface-blue)]"><LayoutTemplate className="h-14 w-14 text-[var(--ds-blue)] opacity-40" /></div>}
                  <div className="flex flex-col gap-1.5 p-4">
                    <b className="text-[18px] text-[var(--ds-blue)]">{k.title}</b>
                    <span className="ds-sm text-[var(--ds-ink-subtle)]">{k.text}</span>
                  </div>
                  <span className={cn('absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold shadow-[0_2px_8px_rgba(17,69,122,0.15)]', k.premium ? 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]' : 'bg-white text-[var(--ds-blue)]')}>
                    {k.premium ? <Crown className="h-3.5 w-3.5" strokeWidth={2.5} /> : <Clock className="h-3.5 w-3.5" strokeWidth={2.5} />}
                    {k.setup} דקות הקמה
                  </span>
                  {on && <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                </button>
              );
            })}
          </div>
        )}

        {/* 2 · communities (the field and location cards come from the classic form below) */}
        {step === 2 && (
          <Block title="לאילו קהילות העסק פונה?" isNew={showNew} hint='גולשים שסימנו את הקהילה שלהם יגלו אתכם ב"מה חדש" ובסינון לפי קהילה.'>
            <TagPicker options={communityOptions} value={pd.communities || []} onChange={set('communities')} addPlaceholder="קהילה שלא ברשימה? הקלידו והוסיפו" />
          </Block>
        )}

        {/* 3 · logo — first in the step */}
        {step === 3 && (
          <Block title="לוגו העסק" isNew={showNew} hint="מוצג בפתיחת הדף, בפרטי הקשר ובכרטיס העסק. בלי לוגו מוצג אייקון התחום.">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <ImageUpload value={pd.logo_url} onChange={set('logo_url')} round label="העלאת לוגו" />
              <span className="text-[13px] text-[var(--ds-ink-muted)]">או</span>
              <button type="button" onClick={generateLogo} disabled={logoBusy}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--ds-border-soft)] bg-white px-4 py-2 text-[14px] font-bold text-[var(--ds-blue)] transition-colors hover:border-[var(--ds-blue)] disabled:opacity-60">
                {logoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {logoBusy ? 'יוצרים לוגו…' : 'צור לוגו עם AI'}
              </button>
            </div>
            {logoErr && <p className="ds-xs text-[var(--ds-danger)]">{logoErr}</p>}
            <p className="ds-xs text-[var(--ds-ink-muted)]">מומלץ להעלות תמונה ריבועית, בגודל 500×500 פיקסלים לפחות, עם רקע לבן או שקוף. הלוגו מוצג בתוך עיגול, אז כדאי להשאיר מרווח קטן סביבו.</p>
          </Block>
        )}

        {/* the classic details form — mounted once, shows only this step's cards */}
        <div className={cn('ds-form', !FORM_SECTIONS[step] && 'hidden')}>
          <BusinessForm
            key={business?.updated_date || 'new'}
            business={business || undefined}
            isAdmin={isAdmin}
            isWizardDraft={isNewMode}
            sections={FORM_SECTIONS[step] || []}
            formRef={formRef}
            onDataChange={setFd}
            onSave={() => {}}
          />
        </div>

        {/* 1 · extra contact details */}
        {step === 1 && (
          <Block title="עוד פרטים לדף" isNew={showNew}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="אימייל להצגה בדף" hint="המייל שאיתו מתחברים לא מוצג באתר"><Text type="email" dir="ltr" value={pd.public_email} onChange={set('public_email')} placeholder="mail@business.co.il" /></Field>
              <Field label="שנת הקמה" hint='מוצג כ"ותק X שנים"'><input type="number" min="1900" max={new Date().getFullYear()} className={inputCls} value={pd.founded_year ?? ''} onChange={(e) => set('founded_year')(e.target.value)} /></Field>
            </div>
          </Block>
        )}
        {step === 2 && isNewMode && (
          <label className="flex items-start gap-3 rounded-[var(--ds-r-md)] bg-white p-4">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--ds-blue)]" />
            <span className="ds-sm text-[var(--ds-ink-subtle)]">קראתי ואני מסכים/ה ל<Link to={createPageUrl('PrivacyPolicy')} target="_blank" className="font-bold text-[var(--ds-blue)] underline">מדיניות הפרטיות</Link> ול<Link to={createPageUrl('TermsOfService')} target="_blank" className="font-bold text-[var(--ds-blue)] underline">תקנון האתר</Link>. אני מאשר/ת שמסרתי את הפרטים מרצון חופשי לצורך פרסום העסק בלבד.</span>
          </label>
        )}


        {/* 5 · content (image) or products (sales) */}
        {step === 5 && kind === 'image' && (
          <>
            <Block title="המוצר מתאים ל..." isNew={showNew}>
              <div className="flex flex-col gap-1">
                <p className="text-[16px] font-bold text-[var(--ds-blue)]">במקום להסביר שוב ושוב בטלפון, כדאי להסביר כבר פה.</p>
                <p className="ds-sm text-[var(--ds-ink-subtle)]">כתבו 5 בעיות או צרכים שהמוצר פותר.</p>
              </div>
              <ItemsEditor items={pd.audience_points} onChange={set('audience_points')} max={5} titleLabel="הבעיה או הצורך" titlePlaceholder="לדוגמה: מבזבזים שעות על עבודה ידנית" textLabel="הסבר קצר" />
            </Block>
            <Block title="היתרונות שלכם" isNew={showNew} hint="עד 3 יתרונות. בלי יתרונות הסקשן לא מופיע.">
              <ItemsEditor items={pd.advantages} onChange={set('advantages')} max={3} numbered titleLabel="היתרון" textLabel="הסבר קצר" />
            </Block>
            <Block title="תהליך העבודה" isNew={showNew} hint="עד 6 שלבים, מהפנייה ועד התוצאה.">
              <ItemsEditor items={pd.process_steps} onChange={set('process_steps')} max={6} numbered titleLabel="השלב" textLabel="תיאור קצר" />
            </Block>
          </>
        )}
        {step === 5 && kind === 'sales' && (
          <>
            <Block title="המוצרים שלכם" isNew={showNew} hint="מוצר, שירות או חבילה עם מחיר. מתפרסמים מיד ומוצגים בדף.">
              {business?.id ? <ProductsEditor business={business} /> : <p className="ds-sm text-[var(--ds-ink-muted)]">אפשר להוסיף מוצרים אחרי שמירת פרטי העסק.</p>}
            </Block>
            <Block title="היתרונות שלכם" isNew={showNew} hint="עד 3 יתרונות. בלי יתרונות הסקשן לא מופיע.">
              <ItemsEditor items={pd.advantages} onChange={set('advantages')} max={3} numbered titleLabel="היתרון" textLabel="הסבר קצר" />
            </Block>
          </>
        )}
        {step === 5 && pdfs.length > 0 && (
          <Block title='באנר "הורידו את הקטלוג"' isNew={showNew} hint="הקובץ הראשון מוצג כבאנר להורדה, והשאר כקישורים מתחתיו.">
            {(() => {
              const f = pdfs[0];
              const d = detail(f.url);
              const hl = [...(d.highlights || []), '', '', ''].slice(0, 3);
              return (
                <div className="flex flex-col gap-4">
                  <b>{f.name || f.original_filename || 'קובץ'}</b>
                  <Field label="תמונת כריכה" hint="לא חובה. בלי תמונה מוצג העמוד הראשון של הקובץ"><ImageUpload value={d.cover_url} onChange={(v) => setDetail(f.url, { cover_url: v })} /></Field>
                  <Field label="תיאור קצר"><Area value={d.description || ''} maxLength={240} rows={3} onChange={(v) => setDetail(f.url, { description: v })} placeholder="למשל: כל הדגמים, המידות והמחירים במקום אחד" /></Field>
                  <Field label='3 נקודות "מה יש בפנים"'>
                    <div className="grid gap-2">{hl.map((t, j) => <Text key={j} value={t} maxLength={60} placeholder={`נקודה ${j + 1}`} onChange={(v) => { const nx = [...hl]; nx[j] = v; setDetail(f.url, { highlights: nx.filter((x) => x.trim()) }); }} />)}</div>
                  </Field>
                </div>
              );
            })()}
          </Block>
        )}

        {/* 6 · what's new */}
        {step === 6 && (
          <Block title="מבצע או בשורה" isNew={showNew} hint='מוצג בדף העסק וב"מבצעים חדשים" בדף הבית. מתפרסם מיד.'>
            {business?.id ? <DealsEditor business={business} /> : <p className="ds-sm text-[var(--ds-ink-muted)]">אפשר להוסיף מבצע אחרי שמירת פרטי העסק.</p>}
          </Block>
        )}

        {/* 7 · design + preview */}
        {step === 7 && kind === 'basic' && (
          <Block title="תצוגה מקדימה">
            <p className="ds-sm text-[var(--ds-ink-subtle)]">דף עסק בסיסי מוצג בעיצוב הקבוע של האתר. אפשר לראות איך הוא ייראה, ולעבור למיניסייט בכל רגע דרך שלב 4.</p>
            {pageUrl && <Button variant="outline" className="self-start" onClick={() => openPreview('classic')}><Eye className="h-4 w-4" />תצוגה מקדימה של הדף</Button>}
          </Block>
        )}
        {step === 7 && kind !== 'basic' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {(TEMPLATES[kind] || []).map((t) => {
              const on = pd.page_template === t.id;
              return (
                <div key={t.id} className={cn('relative flex flex-col overflow-hidden rounded-[var(--ds-r-lg)] border-2 bg-white', on ? 'border-[var(--ds-blue)] shadow-[0_10px_30px_rgba(17,69,122,0.18)]' : 'border-transparent shadow-[0_4px_14px_rgba(17,69,122,0.08)]')}>
                  <button type="button" onClick={() => set('page_template')(t.id)} aria-pressed={on} className="text-start">
                    <img src={t.thumb} alt="" className="aspect-[16/10] w-full object-cover object-top" />
                    <div className="flex flex-col gap-1 p-4 pb-2"><b className="text-[17px] text-[var(--ds-blue)]">{t.name}</b><span className="ds-xs text-[var(--ds-ink-subtle)]">{t.text}</span></div>
                  </button>
                  {pageUrl && <button type="button" onClick={() => openPreview(t.id)} className="ds-sm inline-flex items-center gap-1 self-start px-4 pb-4 font-bold text-[var(--ds-blue)] underline underline-offset-4"><Eye className="h-4 w-4" />תצוגה מקדימה עם הפרטים שלכם</button>}
                  {on && <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                </div>
              );
            })}
          </div>
        )}
        {step === 7 && !isNewMode && business?.is_active && !isAdmin && <p className="ds-xs text-[var(--ds-ink-muted)]">התצוגה המקדימה מציגה את הפרטים שכבר מאושרים. שינויים שעוד מחכים לאישור יופיעו אחרי האישור.</p>}

        {/* 8 · finish (edit mode; in a new business the wizard shows the plans here) */}
        {step === 8 && !isNewMode && (
          <FinishEdit fd={fd} pd={pd} kind={kind} pageUrl={pageUrl} onGo={setStep} copied={copied} setCopied={setCopied} />
        )}

        {msg && <p className={cn('ds-sm rounded-[var(--ds-r-md)] px-4 py-3', msg.ok ? 'bg-[var(--ds-green-tint)] text-[var(--ds-green-text)]' : 'bg-[#fdecec] text-[var(--ds-danger)]')}>{msg.text}</p>}

        {/* step navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(17,69,122,0.12)] pt-5">
          <div className="flex gap-2">
            {step > 1 && <Button variant="outline" onClick={() => setStep(prevOf(step))} disabled={busy}><ArrowRight className="h-4 w-4" />הקודם</Button>}
            {onCancel && step === 1 && <Button variant="outline" onClick={onCancel}>ביטול</Button>}
          </div>
          {step < 8 && (
            <Button onClick={next} disabled={busy} className="px-7">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {isNewMode && (step === 2 || (step === 3 && !upgraded)) ? 'שמירה והמשך' : isNewMode && step === 7 ? 'לסיום ובחירת מסלול פרסום' : `המשך ל${SETUP_STEPS[nextOf(step) - 1].title}`}
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* edit mode: one save bar for all steps */}
      {!isNewMode && (
        <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-40 border-t border-[var(--ds-border-soft)] bg-white/95 backdrop-blur md:bottom-0">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-4 py-3">
            <Button onClick={saveEdit} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}שמירת השינויים</Button>
            {msg?.ok && <span className="ds-sm text-[var(--ds-green-text)]">{msg.text}</span>}
            {!msg && business?.is_active && !isAdmin && <span className="ds-xs text-[var(--ds-ink-muted)]">השמירה כוללת את כל השלבים. בעסק פעיל השינויים עוברים אישור לפני שהם מוצגים</span>}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- step 8 for an existing business: what's filled + how to promote ----------

function FinishEdit({ fd, pd, kind, pageUrl, onGo, copied, setCopied }) {
  const has = (v) => (Array.isArray(v) ? v.length > 0 : !!v);
  const items = [
    ['תיאור העסק', has(fd.description), 1],
    ['טלפון', (fd.phone_numbers || []).some((p) => p?.number), 1],
    ['תחום ומיקום', has(fd.categories) || has(fd.locations), 2],
    ['קהילות', has(pd.communities), 2],
    ['תמונות', has(fd.image_urls), 3],
    ['לוגו', has(pd.logo_url), 3],
    ['סוג הדף', true, 4],
    ...(kind === 'image' ? [['תוכן תדמיתי', has(pd.advantages) || has(pd.audience_points), 5]] : []),
    ...(kind === 'sales' ? [['יתרונות', has(pd.advantages), 5]] : []),
  ];
  const share = () => { navigator.clipboard?.writeText(window.location.origin + pageUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const promos = [
    { icon: Mail, title: 'שליחת מייל פרסומי', text: 'מעצבים מייל ושולחים ללקוחות. כל שליחה מקדמת את הדירוג.', to: '/EmailDesignerHome' },
    { icon: Star, title: 'בקשת המלצות', text: 'המלצות מלקוחות בונות אמון ומקדמות את הדף.', to: createPageUrl('Dashboard') },
    { icon: ShoppingBag, title: 'מבצע חדש', text: 'מבצע או בשורה מופיעים ב"מבצעים חדשים" בדף הבית.', go: 6 },
  ];
  return (
    <div className="flex flex-col gap-6">
      <Block title="מה כבר מוכן בדף">
        <ul className="grid gap-2 sm:grid-cols-2">
          {items.map(([l, ok, n]) => (
            <li key={l} className="flex items-center justify-between gap-3 rounded-[var(--ds-r-md)] bg-[var(--ds-surface-gray)] px-4 py-2.5">
              <span className="flex items-center gap-2 ds-sm font-bold"><span className={cn('flex h-6 w-6 items-center justify-center rounded-full', ok ? 'bg-[var(--ds-green)] text-white' : 'bg-white text-[var(--ds-ink-muted)] ring-1 ring-[var(--ds-border-soft)]')}>{ok ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : '·'}</span>{l}</span>
              {!ok && <button type="button" onClick={() => onGo(n)} className="ds-xs font-bold text-[var(--ds-blue)] underline">להשלמה</button>}
            </li>
          ))}
        </ul>
      </Block>
      <div className="grid gap-4 md:grid-cols-3">
        {promos.map((p) => {
          const body = (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fef3cd] text-[var(--ds-blue)]"><p.icon className="h-5 w-5" /></span>
              <b className="text-[17px] text-[var(--ds-blue)]">{p.title}</b>
              <span className="ds-sm text-[var(--ds-ink-subtle)]">{p.text}</span>
            </>
          );
          const cls = 'flex h-full flex-col items-start gap-2 rounded-[var(--ds-r-lg)] bg-white p-5 text-start shadow-[0_4px_14px_rgba(17,69,122,0.08)] hover:shadow-[0_10px_28px_rgba(17,69,122,0.14)]';
          return p.to ? <Link key={p.title} to={p.to} className={cls}>{body}</Link> : <button key={p.title} type="button" onClick={() => onGo(p.go)} className={cls}>{body}</button>;
        })}
      </div>
      {pageUrl && (
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--ds-r-lg)] bg-[var(--ds-blue)] p-5 text-white">
          <b className="me-auto text-[17px]">שתפו את הדף עם לקוחות וחברים</b>
          <Button variant="yellow" onClick={share}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'הקישור הועתק' : 'העתקת קישור'}</Button>
          <Button as="a" variant="whatsapp" href={`https://wa.me/?text=${encodeURIComponent(window.location.origin + pageUrl)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />וואטסאפ</Button>
          <Button as="a" variant="outline" href={pageUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />צפייה בדף</Button>
        </div>
      )}
    </div>
  );
}
