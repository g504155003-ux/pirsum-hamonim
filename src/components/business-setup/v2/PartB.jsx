import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, Check, CheckCircle2, Eye, FileText, Info, LayoutTemplate, Mail, Monitor, ShoppingBag, Smartphone, Sparkles, Star, Users, X, ListOrdered, Award,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Field, Text, Area, ItemsEditor, ImageUpload } from '@/components/page-editor/fields';
import { ProductsEditor } from '@/components/page-editor/RecordsEditors';
import { Stepper, Frame, ScreenHead, Section, Strip, NavRow, Checklist, scrollToForm } from './kit';

// Part B of the new add-business flow: the landing page, for whoever chose it on the "הידד" screen.
// The business is already sent, so everything saves through updateOwnBusiness. Everything here is optional.
// Spec: docs/business-setup-v2.md, "Part B — landing page, exact spec".

export const TEMPLATES = {
  image: [
    { id: 'service_a', name: 'תדמיתי · מפוצל', text: 'טקסט ולוגו מימין, תמונה גבוהה משמאל' },
    { id: 'service_b', name: 'תדמיתי · תמונה רחבה', text: 'באנר רחב עם הלוגו במרכז' },
  ],
  sales: [
    { id: 'products_a', name: 'מכירתי · באנר ומוצרים', text: 'באנר רחב, גריד מוצרים ופרטי קשר צמודים' },
    { id: 'products_b', name: 'מכירתי · תמונה ומוצר מומלץ', text: 'תמונה גדולה ומוצר מומלץ בכרטיס כחול' },
  ],
};
export const pageKindOf = (b) => (b?.business_type === 'products' ? 'sales' : 'image');
const KIND_LABEL = { sales: 'דף מכירתי', image: 'דף תדמיתי' };
const B_STEPS = ['תוכן הדף', 'עיצוב'];

const list = (v) => (Array.isArray(v) ? v.filter((x) => x && (x.title || '').trim()) : []);

function useCounts(id) {
  const products = useQuery({ queryKey: ['editor', 'Product', id], enabled: !!id, queryFn: () => base44.entities.Product.filter({ business_id: id }, 'sort_order') });
  const deals = useQuery({ queryKey: ['editor', 'Deal', id], enabled: !!id, queryFn: () => base44.entities.Deal.filter({ business_id: id }, '-created_date') });
  return {
    products: (products.data || []).filter((p) => p.is_active !== false).length,
    deals: (deals.data || []).filter((d) => d.is_active !== false && (!d.ends_at || new Date(d.ends_at) > new Date())).length,
  };
}

function sectionRows(kind, pd, b, counts, current) {
  const pdf = (b.pdf_files || []).filter((f) => f?.url && !f.hidden)[0];
  const n = (arr, max) => `${list(arr).length} מתוך ${max}`;
  const row = (key, label, ok, sub, off) => ({ key, label, state: off ? 'off' : ok ? 'done' : current === key ? 'current' : 'todo', sub: off ? sub : ok ? sub : current === key ? 'ממלאים עכשיו' : 'לא חובה · לא יופיע אם ריק' });
  const rows = [
    row('hero', 'פתיחה ותמונות', true, 'מוכן · מהשלבים הקודמים'),
    row('contact', 'פרטי קשר ומפה', true, 'מוכן · מהשלבים הקודמים'),
  ];
  if (kind === 'sales') {
    rows.push(row('products', 'מוצרים', counts.products > 0, `${counts.products} פריטים`));
  } else {
    rows.push(row('audience', 'למי השירות מתאים', list(pd.audience_points).length > 0, n(pd.audience_points, 5)));
  }
  rows.push(row('advantages', 'היתרונות שלכם', list(pd.advantages).length > 0, n(pd.advantages, 3)));
  if (kind === 'image') rows.push(row('process', 'תהליך העבודה', list(pd.process_steps).length > 0, n(pd.process_steps, 6)));
  rows.push(row('deal', 'מבצע או חידוש', counts.deals > 0, counts.deals > 1 ? `${counts.deals} פעילים` : 'פעיל'));
  rows.push(row('catalog', 'באנר קטלוג', !!pdf, 'מוכן · מהקובץ שהעליתם', !pdf));
  if (!pdf) rows[rows.length - 1].sub = 'אין קובץ PDF · לא יופיע';
  return rows;
}

export default function PartB({ business, onSavePage, onFinish, onExit, initialStage = 'content' }) {
  const kind = pageKindOf(business);
  const [stage, setStage] = useState(initialStage); // content | design | done
  const [pd, setPd] = useState(() => ({
    audience_points: business.audience_points || [],
    advantages: business.advantages || [],
    process_steps: business.process_steps || [],
    pdf_details: business.pdf_details || [],
    page_template: TEMPLATES[kind].some((t) => t.id === business.page_template) ? business.page_template : TEMPLATES[kind][0].id,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [focusKey, setFocusKey] = useState(null);
  const [preview, setPreview] = useState(null); // template id open full size
  const headRef = useRef(null);
  const counts = useCounts(business.id);
  const set = (k) => (v) => setPd((x) => ({ ...x, [k]: v }));

  // entering part B saves the kind's first template, so leaving after any screen still leaves a complete page setup
  useEffect(() => {
    if (business.page_template !== pd.page_template) onSavePage({ business_type: business.business_type, page_template: pd.page_template }).catch(() => {});
  }, []);

  useEffect(() => {
    scrollToForm();
    setError('');
    setTimeout(() => headRef.current?.focus({ preventScroll: true }), 300);
  }, [stage]);

  const save = async (patch, nextStage) => {
    setBusy(true); setError('');
    try {
      await onSavePage(patch);
      setStage(nextStage);
    } catch (_) {
      setError('השמירה לא הצליחה. נסו שוב בעוד רגע.');
    } finally {
      setBusy(false);
    }
  };

  const contentPatch = () => {
    const clean = (arr) => (arr || []).filter((x) => (x.title || '').trim());
    return kind === 'sales'
      ? { advantages: clean(pd.advantages), pdf_details: pd.pdf_details }
      : { audience_points: clean(pd.audience_points), advantages: clean(pd.advantages), process_steps: clean(pd.process_steps), pdf_details: pd.pdf_details };
  };

  const rows = sectionRows(kind, pd, business, counts, focusKey);
  const ready = rows.filter((r) => r.state === 'done').length;
  const total = rows.filter((r) => r.state !== 'off').length;
  const pageUrl = business?.id ? createBusinessUrl(business.id, business.name || '') : null;
  const usesSample = kind === 'sales'
    ? !counts.products || !list(pd.advantages).length || !counts.deals
    : !list(pd.audience_points).length || !list(pd.advantages).length || !list(pd.process_steps).length || !counts.deals;

  if (stage === 'done') {
    const t = TEMPLATES[kind].find((x) => x.id === pd.page_template) || TEMPLATES[kind][0];
    return (
      <div dir="rtl" className="ds-root">
        <Done kind={kind} template={t} pageUrl={pageUrl} rows={rows} onPreview={() => setPreview(t.id)} onDesign={() => setStage('design')} onEdit={() => setStage('content')} onFinish={onFinish} />
        {preview && <PreviewDialog url={pageUrl} template={preview} onClose={() => setPreview(null)} />}
      </div>
    );
  }

  const step = stage === 'content' ? 1 : 2;
  const panel = (
    <Checklist eyebrow={`דף נחיתה · ${KIND_LABEL[kind]}`} title="מה יופיע בדף" rows={rows}
      countLabel={`${ready} מתוך ${total} חלקים מוכנים`} footer="הכול לא חובה. מה שלא תמלאו פשוט לא יופיע בדף."
      onRow={(r) => { const el = document.getElementById(`b-${r.key}`); el?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />
  );

  return (
    <div dir="rtl" className="ds-root">
      <div className="flex items-center justify-end px-1 pb-3">
        <button type="button" onClick={onExit} className="text-[13px] font-semibold text-[var(--ds-ink-muted)] underline underline-offset-4 hover:text-[var(--ds-blue)]">שמירה ויציאה לדשבורד</button>
      </div>
      <Stepper steps={B_STEPS} current={step} line={`דף נחיתה · שלב ${step} מתוך 2 · ${KIND_LABEL[kind]}`} />
      <Frame panel={panel}>
        {stage === 'content' ? (
          <Content kind={kind} pd={pd} set={set} setPd={setPd} business={business} headRef={headRef} setFocusKey={setFocusKey} />
        ) : (
          <Design kind={kind} pd={pd} set={set} pageUrl={pageUrl} rows={rows} usesSample={usesSample} headRef={headRef} onPreview={setPreview} />
        )}
        <NavRow
          busy={busy}
          error={error}
          nextLabel={stage === 'content' ? 'המשך לעיצוב' : 'לסיום'}
          onNext={() => (stage === 'content' ? save(contentPatch(), 'design') : save({ page_template: pd.page_template, business_type: business.business_type }, 'done'))}
          onBack={stage === 'design' ? () => setStage('content') : null}
        />
      </Frame>
      {preview && <PreviewDialog url={pageUrl} template={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

// ---------- C6 / C6ב · content by kind ----------

function Content({ kind, pd, set, setPd, business, headRef, setFocusKey }) {
  const pdfs = (business.pdf_files || []).filter((f) => f?.url && !f.hidden);
  const detail = (url) => (pd.pdf_details || []).find((d) => d.url === url) || {};
  const setDetail = (url, patch) => setPd((x) => {
    const has = (x.pdf_details || []).some((d) => d.url === url);
    return { ...x, pdf_details: has ? x.pdf_details.map((d) => (d.url === url ? { ...d, ...patch } : d)) : [...(x.pdf_details || []), { url, ...patch }] };
  });
  const already = ['השם והתיאור', 'לוגו ותמונות', 'טלפון ווואטסאפ', ...(business.addresses?.length ? ['כתובת ומפה'] : []), ...(pdfs.length ? ['קטלוג PDF'] : [])];
  const blockProps = (key) => ({ id: `b-${key}`, onFocusCapture: () => setFocusKey(key) });

  return (
    <>
      <ScreenHead headRef={headRef} title={kind === 'sales' ? 'מה אתם מוכרים?' : 'ספרו על השירות שלכם'} sub="הכול לא חובה. מה שתמלאו יופיע בדף, ומה שלא, פשוט לא יוצג." />
      <Strip tone="blue" title="לא מתחילים מאפס" className="mb-2">כבר יש בדף: {already.join(' · ')}.</Strip>

      {kind === 'sales' && (
        <Section {...blockProps('products')} icon={ShoppingBag} title="המוצרים שלכם" sub="מוצר, שירות או חבילה עם מחיר. נשמרים מיד ומוצגים בדף. לחיצה על פריט בדף פותחת פנייה עם הפריט שנבחר.">
            <ProductsEditor business={business} />
          </Section>
      )}
      {kind === 'image' && (
        <Section {...blockProps('audience')} icon={Users} title="למי השירות מתאים?" sub="עד 5 נקודות: איזו בעיה או צורך אתם פותרים. במקום להסביר שוב ושוב בטלפון, מסבירים כבר פה.">
            <ItemsEditor items={pd.audience_points} onChange={set('audience_points')} max={5} titleLabel="הבעיה או הצורך" titlePlaceholder="לדוגמה: אין זמן לטפל בזה לבד" textLabel="הסבר קצר" />
          </Section>
      )}
      <Section {...blockProps('advantages')} icon={Award} title="היתרונות שלכם" sub="עד 3 יתרונות. יתרון בלי כותרת לא יישמר. בלי יתרונות, הסקשן לא מופיע.">
          <ItemsEditor items={pd.advantages} onChange={set('advantages')} max={3} numbered titleLabel="היתרון" textLabel="הסבר קצר" />
        </Section>
      {kind === 'image' && (
        <Section {...blockProps('process')} icon={ListOrdered} title="תהליך העבודה" sub="עד 6 שלבים, מהפנייה ועד התוצאה.">
            <ItemsEditor items={pd.process_steps} onChange={set('process_steps')} max={6} numbered titleLabel="השלב" textLabel="תיאור קצר" />
          </Section>
      )}
      {pdfs.length > 0 && (() => {
        const f = pdfs[0];
        const d = detail(f.url);
        const hl = [...(d.highlights || []), '', '', ''].slice(0, 3);
        return (
          <Section {...blockProps('catalog')} icon={FileText} title='באנר "הורידו את הקטלוג"' sub="הקובץ הראשון מוצג כבאנר להורדה, והשאר כקישורים מתחתיו.">
              <div className="flex items-center gap-3 rounded-[12px] bg-[var(--ds-surface-blue)] px-4 py-3">
                <FileText className="h-5 w-5 text-[var(--ds-blue)]" />
                <b className="min-w-0 flex-1 truncate text-[15px] text-[var(--ds-blue)]">{f.name || f.original_filename || 'קובץ'}</b>
                <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-bold text-[var(--ds-blue)] underline">צפייה בקובץ</a>
              </div>
              <div className="grid gap-5 sm:grid-cols-[1fr_240px]">
                <div className="flex flex-col gap-4">
                  <Field label="תיאור קצר"><Area value={d.description || ''} maxLength={240} rows={3} onChange={(v) => setDetail(f.url, { description: v })} placeholder="למשל: כל הדגמים, המידות והמחירים במקום אחד" /></Field>
                  <Field label='3 נקודות "מה יש בפנים"'>
                    <div className="grid gap-2">{hl.map((t, j) => <Text key={j} value={t} maxLength={60} placeholder={`נקודה ${j + 1}`} onChange={(v) => { const nx = [...hl]; nx[j] = v; setDetail(f.url, { highlights: nx.filter((x) => x.trim()) }); }} />)}</div>
                  </Field>
                </div>
                <Field label="תמונת כריכה" hint="לא חובה. בלי תמונה מוצג העמוד הראשון של הקובץ"><ImageUpload value={d.cover_url} onChange={(v) => setDetail(f.url, { cover_url: v })} portrait /></Field>
              </div>
              <CatalogMini name={f.name || 'הקטלוג שלנו'} d={d} />
            </Section>
        );
      })()}
    </>
  );
}

function CatalogMini({ name, d }) {
  return (
    <div className="flex items-center gap-4 rounded-[16px] bg-[var(--ds-blue)] p-4 text-white">
      <div className="flex h-24 w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-white/10">
        {d.cover_url ? <img src={d.cover_url} alt="" className="h-full w-full object-cover" /> : <FileText className="h-7 w-7 text-white/70" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold text-[var(--ds-yellow)]">תצוגה מקדימה של הבאנר</div>
        <b className="block truncate text-[16px]">{name}</b>
        {d.description && <p className="line-clamp-2 text-[13px] text-white/80">{d.description}</p>}
        {(d.highlights || []).length > 0 && <ul className="mt-1 flex flex-wrap gap-x-3 text-[12px] text-white/85">{d.highlights.map((h) => <li key={h} className="flex items-center gap-1"><Check className="h-3 w-3 text-[var(--ds-yellow)]" />{h}</li>)}</ul>}
      </div>
      <span className="hidden shrink-0 rounded-full bg-[var(--ds-yellow)] px-4 py-2 text-[13px] font-black text-[var(--ds-blue)] sm:inline">להורדה</span>
    </div>
  );
}

// ---------- C7 · design ----------

function Design({ kind, pd, set, pageUrl, rows, usesSample, headRef, onPreview }) {
  const chips = rows.filter((r) => r.state === 'done').map((r) => r.label);
  return (
    <>
      <ScreenHead headRef={headRef} title="איך הדף ייראה?" sub="בחרו עיצוב. אפשר להחליף אותו בכל רגע מהדשבורד." />
      <Strip tone="blue" title="זה רק העיצוב" className="mb-6">התוכן זהה בשני העיצובים. משתנה רק הסידור והמראה.</Strip>
      <div className="grid gap-4 sm:grid-cols-2">
        {TEMPLATES[kind].map((t) => {
          const on = pd.page_template === t.id;
          return (
            <div key={t.id} className={cn('relative flex flex-col overflow-hidden rounded-[18px] border-2 bg-white transition-shadow', on ? 'border-[var(--ds-blue)] shadow-[0_10px_30px_rgba(17,69,122,0.18)]' : 'border-[rgba(17,69,122,0.12)] shadow-[0_4px_14px_rgba(17,69,122,0.06)]')}>
              <button type="button" onClick={() => set('page_template')(t.id)} aria-pressed={on} className="text-start">
                <div className="relative">
                  <LiveThumb url={pageUrl} template={t.id} />
                  {usesSample && <span className="absolute bottom-2 right-2 rounded-full bg-[var(--ds-yellow)] px-2.5 py-0.5 text-[12px] font-black text-[var(--ds-blue)] shadow">לדוגמה</span>}
                </div>
                <div className="flex flex-col gap-1 p-4 pb-2"><b className="text-[17px] text-[var(--ds-blue)]">{t.name}</b><span className="text-[13px] text-[var(--ds-ink-subtle)]">{t.text}</span></div>
              </button>
              <button type="button" onClick={() => onPreview(t.id)} className="inline-flex items-center gap-1.5 self-start px-4 pb-4 text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4"><Eye className="h-4 w-4" />תצוגה מקדימה עם הפרטים שלכם</button>
              {on && <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white shadow"><Check className="h-4 w-4" strokeWidth={3} /></span>}
            </div>
          );
        })}
      </div>
      {usesSample && (
        <p className="mt-3 flex items-start gap-2 text-[13px] text-[var(--ds-ink-subtle)]"><Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ds-blue)]" />
          חלקים שעוד לא מילאתם מוצגים כאן עם תוכן לדוגמה, רק בתצוגה המקדימה. בדף שיתפרסם הם פשוט לא יופיעו, עד שתוסיפו אותם.
        </p>
      )}
      <div className="mt-6 rounded-[16px] bg-[#f4f7fb] p-4">
        <b className="text-[14px] text-[var(--ds-blue)]">בשני העיצובים יופיעו</b>
        <div className="mt-2 flex flex-wrap gap-1.5">{chips.map((c) => <span key={c} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12.5px] font-bold text-[var(--ds-green-text)] ring-1 ring-[rgba(79,191,38,0.35)]"><Check className="h-3 w-3" strokeWidth={3} />{c}</span>)}</div>
        <p className="mt-2 text-[12.5px] text-[var(--ds-ink-muted)]">שני העיצובים מותאמים לטלפון. בתצוגה המקדימה אפשר לעבור בין מחשב לטלפון.</p>
      </div>
    </>
  );
}

// live render of the real template with this business's data, scaled down (desktop 1440, top ~900px)
export function LiveThumb({ url, template }) {
  const box = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    if (!box.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const scale = w / 1440;
  return (
    <div ref={box} className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--ds-surface-blue)]" aria-hidden>
      {url && w > 0 && (
        <iframe title="" src={`${url}?template=${template}&demo=fill`} loading="lazy" tabIndex={-1}
          className="pointer-events-none absolute right-0 top-0 origin-top-right border-0"
          style={{ width: 1440, height: 900, transform: `scale(${scale})` }} />
      )}
    </div>
  );
}

function PreviewDialog({ url, template, onClose }) {
  const [device, setDevice] = useState('desktop');
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div dir="rtl" role="dialog" aria-modal="true" aria-label="תצוגה מקדימה" className="fixed inset-0 z-[70] flex flex-col bg-[rgba(10,30,55,0.75)] p-3 sm:p-6">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex rounded-full bg-white p-1">
          {[['desktop', Monitor, 'מחשב'], ['phone', Smartphone, 'טלפון']].map(([id, Icon, label]) => (
            <button key={id} type="button" onClick={() => setDevice(id)} aria-pressed={device === id} className={cn('inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[14px] font-bold', device === id ? 'bg-[var(--ds-blue)] text-white' : 'text-[var(--ds-blue)]')}><Icon className="h-4 w-4" />{label}</button>
          ))}
        </div>
        <span className="me-auto hidden text-[13px] text-white/80 sm:inline">חלקים ריקים מוצגים כאן לדוגמה בלבד</span>
        <button type="button" onClick={onClose} aria-label="סגירה" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[var(--ds-blue)]"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex min-h-0 flex-1 justify-center">
        <iframe title="תצוגה מקדימה של הדף" src={`${url}?template=${template}&demo=fill`} className={cn('h-full rounded-[14px] border-0 bg-white', device === 'phone' ? 'w-[390px] max-w-full' : 'w-full')} />
      </div>
    </div>
  );
}

// ---------- C8 · done ----------

function Done({ kind, template, pageUrl, rows, onPreview, onDesign, onEdit, onFinish }) {
  const summary = rows.filter((r) => r.state === 'done').map((r) => r.label).join(' · ');
  const promos = [
    { icon: Mail, title: 'שליחת מייל פרסומי', text: 'מעצבים מייל ושולחים ללקוחות. כל שליחה מקדמת את הדירוג.', to: '/EmailDesignerHome' },
    { icon: Star, title: 'בקשת המלצות', text: 'המלצות מלקוחות בונות אמון ומקדמות את הדף.', to: createPageUrl('Dashboard') },
    { icon: ShoppingBag, title: 'מבצע חדש', text: 'מבצע או בשורה מופיעים ב"מבצעים חדשים" בדף הבית.', to: createPageUrl('Dashboard') },
  ];
  return (
    <div className="mx-auto flex max-w-[760px] flex-col items-center px-1 pt-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--ds-green)] text-white shadow-[0_8px_24px_rgba(79,191,38,0.35)]"><CheckCircle2 className="h-9 w-9" /></span>
      <span className="mt-4 rounded-full bg-[var(--ds-surface-blue)] px-3 py-1 text-[13px] font-bold text-[var(--ds-blue)]">דף נחיתה · {KIND_LABEL[kind]}</span>
      <h2 className="mt-3 text-[30px] font-black text-[var(--ds-blue)] sm:text-[36px]">דף הנחיתה מוכן!</h2>
      <p className="mt-2 text-[15px] text-[var(--ds-ink-subtle)]">הכול נשמר. הדף יעלה לאוויר יחד עם העסק, בעיצוב שבחרתם.</p>

      <div className="mt-8 w-full overflow-hidden rounded-[20px] border border-[rgba(17,69,122,0.12)] bg-white text-start shadow-[0_10px_30px_rgba(17,69,122,0.1)]">
        <LiveThumb url={pageUrl} template={template.id} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 p-5">
          <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
            <b className="flex items-center gap-2 text-[17px] text-[var(--ds-blue)]"><LayoutTemplate className="h-5 w-5" />{template.name}</b>
            <p className="mt-1 text-[13px] text-[var(--ds-ink-muted)]">{summary}</p>
          </div>
          <button type="button" onClick={onPreview} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4"><Eye className="h-4 w-4" />צפייה בתצוגה מקדימה</button>
          <button type="button" onClick={onDesign} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4"><Sparkles className="h-4 w-4" />החלפת עיצוב</button>
        </div>
      </div>

      <h3 className="mt-10 self-start text-[18px] font-black text-[var(--ds-blue)]">מה עוד אפשר לעשות</h3>
      <div className="mt-3 grid w-full gap-3 text-start md:grid-cols-3">
        {promos.map((p) => (
          <Link key={p.title} to={p.to} onClick={onFinish} className="flex h-full flex-col items-start gap-2 rounded-[16px] bg-white p-5 shadow-[0_4px_14px_rgba(17,69,122,0.08)] hover:shadow-[0_10px_28px_rgba(17,69,122,0.14)]">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fef3cd] text-[var(--ds-blue)]"><p.icon className="h-5 w-5" /></span>
            <b className="text-[16px] text-[var(--ds-blue)]">{p.title}</b>
            <span className="text-[13px] text-[var(--ds-ink-subtle)]">{p.text}</span>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <button type="button" onClick={onFinish} className="ds-btn-clouds inline-flex h-[52px] items-center gap-2.5 rounded-full bg-[var(--ds-blue)] px-8 text-[16px] font-black text-white">לדשבורד<ArrowLeft className="h-4 w-4" /></button>
        <button type="button" onClick={onEdit} className="text-[15px] font-semibold text-[var(--ds-ink-muted)] underline underline-offset-4 hover:text-[var(--ds-blue)]">חזרה לעריכת הדף</button>
      </div>
    </div>
  );
}
