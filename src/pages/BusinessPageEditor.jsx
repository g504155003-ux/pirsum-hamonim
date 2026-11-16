import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Loader2, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Button, Card, Chip, Badge, SectionHead } from '@/components/ds';
import { Field, Text, Area, ItemsEditor, ImageUpload, ShowRule, inputCls } from '@/components/page-editor/fields';
import { DealsEditor, ProductsEditor } from '@/components/page-editor/RecordsEditors';
import { useCommunities, registerCommunities } from '@/lib/communities';
import TagPicker from '@/components/ds/TagPicker';

// The existing "עריכת פרטים" form (name, description, images, phones, addresses, hours, files…) as the main tab
const BusinessForm = lazy(() => import('@/components/BusinessForm'));

// "עיצוב דף העסק" — where the owner picks a template and fills the content of the new business pages.
// Page fields follow the same rule as "עריכת פרטים": on an active business (non-admin) they are saved
// as pending changes for admin approval; deals and products are published right away.

const PAGE_FIELDS = ['page_template', 'business_type', 'communities', 'logo_url', 'founded_year', 'public_email', 'audience_points', 'advantages', 'process_steps', 'pdf_details'];

const TEMPLATES = {
  service: [
    { id: 'service_a', name: 'שירות · מפוצל', text: 'טקסט ולוגו מימין, תמונה גבוהה משמאל', thumb: '/ds/templates/sA.jpg' },
    { id: 'service_b', name: 'שירות · תמונה רחבה', text: 'תמונה רחבה עם הלוגו במרכז', thumb: '/ds/templates/sB.jpg' },
  ],
  products: [
    { id: 'products_a', name: 'מוצרים · תמונה מלאה', text: 'הירו כהה, גריד מוצרים ועמודת יצירת קשר צמודה', thumb: '/ds/templates/pA.jpg' },
    { id: 'products_b', name: 'מוצרים · גריד תמונות', text: 'ארבע תמונות, מוצר מומלץ בכרטיס כחול', thumb: '/ds/templates/pB.jpg' },
  ],
};

const parsePending = (b) => {
  if (!b?.has_pending_changes || !b.pending_changes) return {};
  try { return typeof b.pending_changes === 'string' ? JSON.parse(b.pending_changes) : b.pending_changes; } catch { return {}; }
};

const TABS = [['details', 'פרטי העסק'], ['template', 'תבנית'], ['brand', 'מיתוג'], ['content', 'תוכן הדף'], ['catalog', 'קטלוג'], ['deal', 'מבצע / חידוש'], ['products', 'מוצרים ושירותים']];

export default function BusinessPageEditor() {
  const qc = useQueryClient();
  const communityOptions = useCommunities();
  const id = new URLSearchParams(window.location.search).get('id');
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'details');
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const { data: user, isLoading: userLoading } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me().catch(() => null) });
  const { data: business, isLoading } = useQuery({
    queryKey: ['editor-business', id],
    enabled: !!id && !!user,
    queryFn: async () => (await base44.entities.Business.filter({ id }))[0] || null,
  });

  const isAdmin = user?.role === 'admin';
  const canEdit = !!business && (isAdmin || user?.email === business.owner_email || user?.email === business.created_by);
  const pending = useMemo(() => parsePending(business), [business]);
  const hasPendingPage = PAGE_FIELDS.some((k) => k in pending);

  useEffect(() => {
    if (!business) return;
    const src = { ...business, ...pending }; // the owner continues from their latest (pending) version
    setForm(Object.fromEntries(PAGE_FIELDS.map((k) => [k, src[k] ?? (Array.isArray(business[k]) ? [] : null)])));
  }, [business, pending]);

  if (userLoading || (user && isLoading)) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[var(--ds-blue)]" /></div>;
  if (!user) {
    base44.auth.redirectToLogin(window.location.href);
    return null;
  }
  if (!business || !canEdit) {
    return <div className="ds-root mx-auto max-w-xl py-24 text-center"><h1 className="ds-h2">אין גישה לעסק הזה</h1><Link to={createPageUrl('Dashboard')} className="ds-body mt-4 inline-block underline">חזרה לאזור האישי</Link></div>;
  }
  if (!form) return null;

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const type = form.business_type || (['products_a', 'products_b'].includes(form.page_template) ? 'products' : form.page_template?.startsWith('service') ? 'service' : null);
  const pageUrl = createBusinessUrl(business.id, business.name);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const data = { ...form, founded_year: form.founded_year ? Number(form.founded_year) : null, business_type: type || null };
    // drop empty list items
    ['audience_points', 'advantages', 'process_steps'].forEach((k) => { data[k] = (data[k] || []).filter((x) => x?.title?.trim()); });
    try {
      await registerCommunities(data.communities, communityOptions);
      if (business.is_active && !isAdmin) {
        await base44.functions.invoke('updateOwnBusiness', {
          businessId: business.id,
          data: { has_pending_changes: true, pending_changes: JSON.stringify({ ...pending, ...data }) },
        });
        try {
          const { getAdminNotificationEmails } = await import('@/lib/adminRecipients');
          const html = `<div dir="rtl"><h3>בעל עסק עדכן את עיצוב דף העסק וממתין לאישור</h3><p><strong>שם העסק:</strong> ${business.name}</p><p>השינויים (תבנית, מיתוג ותוכן הדף) שמורים ומחכים לאישור.</p></div>`;
          for (const to of await getAdminNotificationEmails()) {
            await sendEmailViaResend({ to, subject: `עיצוב דף עסק ממתין לאישור: ${business.name}`, html, from_name: 'מערכת פרסום המונים', raw_html: true }).catch(() => {});
          }
        } catch (_) {}
        setMessage({ ok: true, text: 'השינויים נשמרו ומחכים לאישור המערכת. עד האישור הדף ממשיך להיות מוצג כמו שהוא.' });
      } else {
        await base44.functions.invoke('updateOwnBusiness', { businessId: business.id, data });
        setMessage({ ok: true, text: 'השינויים נשמרו בהצלחה.' });
      }
      qc.invalidateQueries({ queryKey: ['editor-business', id] });
      qc.invalidateQueries({ queryKey: ['business-clean'] });
    } catch (e) {
      setMessage({ ok: false, text: 'השמירה נכשלה: ' + (e.message || '') });
    } finally {
      setSaving(false);
    }
  };

  const pageTab = ['template', 'brand', 'content', 'catalog'].includes(tab);
  const pdfs = (business.pdf_files || []).filter((f) => f?.url && !f.hidden);
  const detail = (url) => (form.pdf_details || []).find((d) => d.url === url) || { url, highlights: [] };
  const setDetail = (url, patch) => {
    const rest = (form.pdf_details || []).filter((d) => d.url !== url);
    set('pdf_details')([...rest, { ...detail(url), ...patch }]);
  };

  return (
    <div dir="rtl" className="ds-root min-h-screen bg-[var(--ds-surface-cream)] pb-28">
      <div className="mx-auto max-w-[1200px] px-4 pt-8">
        <Link to={createPageUrl('Dashboard')} className="ds-sm inline-flex items-center gap-1 font-semibold hover:underline"><ArrowRight className="h-4 w-4" />חזרה לאזור האישי</Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <SectionHead title="עיצוב דף" highlight="העסק" subtitle={business.name} />
          <Button as="a" href={pageUrl} target="_blank" rel="noopener noreferrer" variant="outline" size="sm"><ExternalLink className="h-4 w-4" />צפייה בדף</Button>
        </div>
        {hasPendingPage && <p className="ds-sm mt-4 rounded-[var(--ds-r-md)] bg-[var(--ds-yellow-tint)] px-4 py-3">⏳ יש שינויים בעיצוב הדף שמחכים לאישור. אפשר להמשיך לערוך — הם יתווספו לאותה בקשה.</p>}

        <div className="mt-6 flex flex-wrap gap-2">{TABS.map(([k, l]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{l}</Chip>)}</div>

        <Card className="mt-6 flex flex-col gap-6 p-6 lg:p-8">
          {tab === 'details' && (
            <>
              <ShowRule>פרטי הבסיס של העסק — מופיעים בכל התבניות ובכרטיס העסק באתר. בעסק פעיל השינויים עוברים אישור לפני שהם מוצגים.</ShowRule>
              <Suspense fallback={<Loader2 className="h-6 w-6 animate-spin text-[var(--ds-blue)]" />}>
                <div className="ds-form">
                <BusinessForm
                  key={business.updated_date}
                  business={business}
                  isAdmin={isAdmin}
                  onSave={() => {
                    qc.invalidateQueries({ queryKey: ['editor-business', id] });
                    qc.invalidateQueries({ queryKey: ['business-clean'] });
                    qc.invalidateQueries({ queryKey: ['userBusinesses'] });
                  }}
                />
                </div>
              </Suspense>
            </>
          )}

          {tab === 'template' && (
            <>
              <ShowRule>עסק שלא בחר תבנית ממשיך להיות מוצג בתבנית הקיימת. אפשר להחליף תבנית בכל רגע — התוכן נשמר.</ShowRule>
              <Field label="מה העסק שלכם?">
                <div className="flex flex-wrap gap-2">
                  {[['service', 'נותן שירות'], ['products', 'מוכר מוצרים']].map(([k, l]) => (
                    <Chip key={k} active={type === k} onClick={() => setForm((f) => ({ ...f, business_type: k, page_template: f.page_template?.startsWith(k) ? f.page_template : 'classic' }))}>{l}</Chip>
                  ))}
                </div>
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                {[{ id: 'classic', name: 'התבנית הקיימת', text: 'הדף כפי שהוא היום, בשפה החדשה', thumb: null }, ...(TEMPLATES[type] || [])].map((t) => (
                  <button key={t.id} type="button" onClick={() => set('page_template')(t.id)}
                    className={cn('relative flex flex-col overflow-hidden rounded-[var(--ds-r-lg)] border-2 text-start transition-colors', form.page_template === t.id || (!form.page_template && t.id === 'classic') ? 'border-[var(--ds-blue)]' : 'border-[var(--ds-border-soft)] hover:border-[var(--ds-ink-subtle)]')}>
                    {t.thumb ? <img src={t.thumb} alt="" className="aspect-[4/3] w-full object-cover object-top" /> : <div className="flex aspect-[4/3] w-full items-center justify-center bg-[var(--ds-surface-blue)] ds-sm text-[var(--ds-ink-muted)]">הדף הנוכחי</div>}
                    <div className="p-3">
                      <b className="block">{t.name}</b>
                      <span className="ds-xs text-[var(--ds-ink-muted)]">{t.text}</span>
                    </div>
                    {(form.page_template === t.id || (!form.page_template && t.id === 'classic')) && <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white"><Check className="h-4 w-4" /></span>}
                    {t.id !== 'classic' && <a href={`${pageUrl}?template=${t.id}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="ds-xs px-3 pb-3 font-bold underline">תצוגה מקדימה ←</a>}
                  </button>
                ))}
              </div>
              {!type && <p className="ds-sm text-[var(--ds-ink-muted)]">בחרו קודם אם העסק נותן שירות או מוכר מוצרים, ואז יופיעו התבניות המתאימות.</p>}
            </>
          )}

          {tab === 'brand' && (
            <>
              <Field label="לוגו העסק" hint="מוצג בפתיחת הדף, בפרטי הקשר ובכרטיס העסק. בלי לוגו — לא יוצג מקום ללוגו."><ImageUpload value={form.logo_url} onChange={set('logo_url')} round label="העלאת לוגו" /></Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="שנת הקמה" hint='מוצג כ"ותק X שנים"'><input type="number" min="1900" max={new Date().getFullYear()} className={inputCls} value={form.founded_year ?? ''} onChange={(e) => set('founded_year')(e.target.value)} /></Field>
                <Field label="אימייל להצגה בדף" hint="המייל שאיתו אתם מתחברים לא מוצג באתר"><Text type="email" dir="ltr" value={form.public_email} onChange={set('public_email')} placeholder="mail@business.co.il" /></Field>
              </div>
              <div className="flex flex-col gap-2 border-t border-[var(--ds-border-soft)] pt-5">
                <span className="ds-sm font-bold">לאילו קהילות העסק פונה?</span>
                <span className="ds-xs text-[var(--ds-ink-muted)]">גולשים שסימנו את הקהילה שלהם יראו את החדשות שלכם ב"מה חדש בקהילה שלי" בדף הבית.</span>
                <TagPicker options={communityOptions} value={form.communities || []} onChange={set('communities')} addPlaceholder="קהילה שלא ברשימה? הקלידו והוסיפו" />
              </div>
            </>
          )}

          {tab === 'content' && (
            <>
              <div className="flex flex-col gap-3">
                <h3 className="ds-h4">"זה בשבילכם אם…"</h3>
                <ShowRule>מוצג בתבניות השירות. עד 5 מצבים שהעסק פותר. בלי מצבים — הסקשן לא מופיע.</ShowRule>
                <ItemsEditor items={form.audience_points} onChange={set('audience_points')} max={5} titleLabel="המצב" titlePlaceholder="לדוגמה: אתם מחפשים מטרייה עמידה לרוח" textLabel="הסבר קצר" />
              </div>
              <div className="flex flex-col gap-3 border-t border-[var(--ds-border-soft)] pt-6">
                <h3 className="ds-h4">היתרונות / במה אתם שונים</h3>
                <ShowRule>מוצג בכל התבניות. עד 3 יתרונות. בלי יתרונות — הסקשן לא מופיע.</ShowRule>
                <ItemsEditor items={form.advantages} onChange={set('advantages')} max={3} numbered titleLabel="היתרון" textLabel="הסבר קצר" />
              </div>
              <div className="flex flex-col gap-3 border-t border-[var(--ds-border-soft)] pt-6">
                <h3 className="ds-h4">תהליך העבודה</h3>
                <ShowRule>מוצג בתבניות השירות, יחד עם "תיאור מפורט" מעריכת הפרטים. עד 6 שלבים.</ShowRule>
                <ItemsEditor items={form.process_steps} onChange={set('process_steps')} max={6} numbered titleLabel="השלב" textLabel="תיאור קצר" />
              </div>
            </>
          )}

          {tab === 'catalog' && (
            <>
              <ShowRule>הקובץ הראשון מוצג כבאנר "הורידו את הקטלוג", והשאר כקישורים מתחתיו. את הקבצים עצמם מוסיפים ב"עריכת פרטים".</ShowRule>
              {pdfs.length === 0 && <p className="ds-body text-[var(--ds-ink-muted)]">עדיין לא הועלו קבצי PDF לעסק.</p>}
              {pdfs.map((f, i) => {
                const d = detail(f.url);
                const hl = [...(d.highlights || []), '', '', ''].slice(0, 3);
                return (
                  <div key={f.url} className={cn('flex flex-col gap-4', i > 0 && 'border-t border-[var(--ds-border-soft)] pt-6')}>
                    <div className="flex items-center gap-2"><b>{f.name || f.original_filename || 'קובץ'}</b>{i === 0 && <Badge>מוצג בבאנר</Badge>}</div>
                    {i === 0 && (
                      <>
                        <Field label="תמונת כריכה" hint="יחס A4 לאורך. בלי כריכה — מוצגת כריכה כחולה עם הלוגו"><ImageUpload value={d.cover_url} onChange={(v) => setDetail(f.url, { cover_url: v })} /></Field>
                        <Field label="תיאור קצר" hint="משפט או שניים מתחת לכותרת הבאנר. אם ריק — לא מוצג"><Area value={d.description || ''} maxLength={240} rows={3} onChange={(v) => setDetail(f.url, { description: v })} placeholder="למשל: כל הדגמים, המידות והמחירים במקום אחד" /></Field>
                        <Field label='3 נקודות "מה יש בפנים"'>
                          <div className="grid gap-2">{hl.map((t, j) => <Text key={j} value={t} maxLength={60} placeholder={`נקודה ${j + 1}`} onChange={(v) => { const next = [...hl]; next[j] = v; setDetail(f.url, { highlights: next.filter((x) => x.trim()) }); }} />)}</div>
                        </Field>
                        <Field label="מספר עמודים"><input type="number" min="1" className={cn(inputCls, 'max-w-[160px]')} value={d.page_count ?? ''} onChange={(e) => setDetail(f.url, { page_count: e.target.value ? Number(e.target.value) : null })} /></Field>
                      </>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {tab === 'deal' && <DealsEditor business={business} />}
          {tab === 'products' && <ProductsEditor business={business} />}
        </Card>
      </div>

      {pageTab && (
        <div className="fixed inset-x-0 bottom-[72px] z-40 border-t md:bottom-0 border-[var(--ds-border-soft)] bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-4 py-3">
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}שמירת דף העסק</Button>
            {message && <span className={cn('ds-sm', message.ok ? 'text-[var(--ds-green-text)]' : 'text-[var(--ds-danger)]')}>{message.text}</span>}
            {!message && business.is_active && !isAdmin && <span className="ds-xs text-[var(--ds-ink-muted)]">השינויים בתבנית, במיתוג ובתוכן עוברים אישור לפני שהם מוצגים</span>}
          </div>
        </div>
      )}
    </div>
  );
}
