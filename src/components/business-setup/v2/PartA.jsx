import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import './v2.css';
import { Check, ChevronLeft, Eye, FileText, Hand, Image as ImageIcon, Loader2, MapPin, MessageCircle, Monitor,
  Phone, Plus, Repeat, Route, Search, Sparkles, Store, Tag, Trash2, Truck, Upload, Users, Video, X, Briefcase, AlignRight, Contact,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { useCommunities } from '@/lib/communities';
import { topicCoverFor, isTopicCover } from '@/lib/topicCovers';
import TagPicker from '@/components/ds/TagPicker';
import BusinessCard from '@/components/BusinessCard';
import {
  Stepper, Frame, ScreenHead, Section, FloatInput, Strip, NavRow, Checklist, ChecklistBar, ChoiceChip, CityPick, StreetPick, jumpTo,
} from './kit';
import {
  KINDS, REGIONS, REFERRALS, SHORT_MAX, regionLabel, words, step1Rows, step2Rows, step3Rows, allDone, toPayload,
} from './model';

export const PART_A_STEPS = ['העסק', 'תחום ומיקום', 'תמונות ותקנון'];
const MAX_PAGE_IMAGES = 10;

// round logo tile: empty = dashed upload box, filled = the logo with a remove button
function LogoTile({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setBusy(true);
    try { onChange((await base44.integrations.Core.UploadFile({ file })).file_url); } catch (_) { /* the tile stays empty */ } finally { setBusy(false); }
  };
  if (value) {
    return (
      <div className="relative h-[104px] w-[104px] overflow-hidden rounded-[16px] border border-[rgba(17,69,122,0.15)] bg-white p-2">
        <img src={value} alt="הלוגו" className="h-full w-full object-contain" />
        <button type="button" aria-label="הסרת הלוגו" onClick={() => onChange('')} className="absolute left-1 top-1 rounded-full bg-white p-1 text-[var(--ds-danger)] shadow"><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
    );
  }
  return (
    <label className="flex h-[104px] w-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[16px] border-2 border-dashed border-[rgba(17,69,122,0.2)] bg-[#f7f9fc] text-[13px] font-bold text-[var(--ds-blue)] hover:border-[var(--ds-blue)]">
      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}לוגו
      <input type="file" accept="image/*" className="hidden" onChange={pick} disabled={busy} />
    </label>
  );
}

const quillModules = { toolbar: [['bold'], [{ list: 'bullet' }, { list: 'ordered' }], ['link']] };
const quillFormats = ['bold', 'list', 'bullet', 'link'];

/**
 * Part A of the new add-business flow: 3 screens up to "המשך למבצע".
 * form / setForm live in the wizard (so the deal, plan and part B screens read the same data).
 * onStepDone(step, payload) saves the draft (the wizard creates it after step 1) and moves on; it throws on failure.
 */
export default function PartA({ form, setForm, step, setStep, consent, setConsent, onStepDone, onCheckName, draftId, onExit }) {
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const [tried, setTried] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [barOpen, setBarOpen] = useState(false);
  const [focus, setFocus] = useState(null);
  const [supers, setSupers] = useState([]);
  const headRef = useRef(null);

  useEffect(() => {
    base44.entities.SuperCategory.list('order', 100).then((s) => setSupers(s || [])).catch(() => setSupers([]));
  }, []);

  // one screen per step: focus the heading (her note 19). The wizard scrolls to the form.
  useEffect(() => {
    setError(''); setBarOpen(false);
    setTimeout(() => headRef.current?.focus({ preventScroll: true }), 300);
  }, [step]);

  const superOfMain = useMemo(() => supers.find((s) => s.name === form.main_category), [supers, form.main_category]);
  const subNames = useMemo(() => (superOfMain?.sub_categories || []).map((x) => x.name), [superOfMain]);

  const opt = { tried: tried[step], focus, consent, subNames };
  const rows = step === 1 ? step1Rows(form, opt) : step === 2 ? step2Rows(form, opt) : step3Rows(form, opt);
  const ok = allDone(rows);

  const next = async () => {
    setError('');
    if (!ok) {
      setTried((t) => ({ ...t, [step]: true }));
      setBarOpen(true);
      const first = rows.find((r) => r.state !== 'done');
      if (first?.target) jumpTo(first.target);
      setError('כמה שדות חובה עוד חסרים. הם מסומנים בכתום ברשימה.');
      return;
    }
    setBusy(true);
    try {
      if (step === 1) {
        const nameErr = await onCheckName(form.name);
        if (nameErr) { setError(nameErr); jumpTo('f-name'); return; }
      }
      await onStepDone(step, toPayload(form));
      if (step < 3) setStep(step + 1);
    } catch (e) {
      setError(/not found/i.test(e?.message || '') ? 'הטיוטה הזו כבר לא קיימת במערכת. רעננו את הדף כדי להתחיל מחדש.' : 'השמירה לא הצליחה. נסו שוב בעוד רגע.');
    } finally {
      setBusy(false);
    }
  };

  const panel = (
    <Checklist
      eyebrow={`שלב ${step} מתוך 3`}
      title={PART_A_STEPS[step - 1]}
      rows={rows}
      countLabel={step === 3 ? (ok ? 'כל שדות החובה מולאו' : undefined) : undefined}
      optional={step === 1 ? 'מספר נוסף, וואטסאפ' : step === 2 ? 'אזורי משלוח, תגיות לחיפוש, קהילות' : 'לוגו ותמונות, קטלוג PDF, סרטון'}
      onRow={(r) => jumpTo(r.target)}
    />
  );

  const left = step === 1 ? 'כ-3 דקות לסיום' : step === 2 ? 'עוד כ-2 דקות' : 'כמעט סיימנו';

  return (
    <div dir="rtl" className="ds-root">
      <div className="flex items-center justify-end px-1 pb-3">
        {onExit && <button type="button" onClick={onExit} className="text-[13px] font-semibold text-[var(--ds-ink-muted)] underline underline-offset-4 hover:text-[var(--ds-blue)]">שמירה כטיוטה ויציאה</button>}
      </div>
      <Stepper steps={PART_A_STEPS} current={step} line={`שלב ${step} מתוך 3 · ${left}`} />
      <div className="mt-4"><ChecklistBar rows={rows} open={barOpen} setOpen={setBarOpen} onRow={(r) => jumpTo(r.target)} /></div>
      <Frame panel={panel}>
        {step === 1 && <Step1 form={form} set={set} setForm={setForm} tried={tried[1]} setFocus={setFocus} headRef={headRef} />}
        {step === 2 && <Step2 form={form} set={set} setForm={setForm} tried={tried[2]} supers={supers} headRef={headRef} />}
        {step === 3 && <Step3 form={form} set={set} setForm={setForm} tried={tried[3]} consent={consent} setConsent={setConsent} draftId={draftId} headRef={headRef} />}
        <NavRow
          onNext={next}
          busy={busy}
          error={error}
          nextLabel={step === 3 ? 'המשך למבצע' : 'המשך'}
          onBack={step > 1 ? () => setStep(step - 1) : null}
        />
        {step === 3 && <p className="mt-3 flex items-center gap-2 text-[13px] text-[var(--ds-ink-muted)]"><Check className="h-4 w-4 text-[var(--ds-green-text)]" />עוד שני צעדים קצרים: מבצע (לא חובה) ובחירת מסלול, ושם שולחים לאישור.</p>}
      </Frame>
    </div>
  );
}

// ---------- step 1 · העסק ----------

function AiChip({ busy, onClick, children }) {
  return (
    <button type="button" onClick={onClick} disabled={busy}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[var(--ds-surface-blue)] px-3 text-[13px] font-bold text-[var(--ds-blue)] hover:bg-[#dfe8f3] disabled:opacity-60">
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{children}
    </button>
  );
}

function Step1({ form, set, setForm, tried, setFocus, headRef }) {
  const [ai, setAi] = useState({});
  const [aiErr, setAiErr] = useState('');
  const w = words(form.description);
  const firstInvalid = tried && !form.phones[0]?.number;

  const setPhone = (i, patch) => setForm((f) => ({ ...f, phones: f.phones.map((p, j) => (j === i ? { ...p, ...patch } : p)) }));
  const onDesc = (v) => {
    const list = v.split(/\s+/);
    const count = list.filter(Boolean).length;
    set('description')(count > SHORT_MAX ? list.filter(Boolean).slice(0, SHORT_MAX).join(' ') : v);
  };

  const generate = async (field) => {
    setAiErr('');
    if (!form.name.trim()) { setAiErr('כדי לנסח עם AI צריך קודם למלא את שם העסק.'); return; }
    setAi((x) => ({ ...x, [field]: true }));
    try {
      const res = await base44.functions.invoke('generateBusinessContent', { name: form.name, base_description: field === 'description' ? form.description : (form.detailed_description || form.description), type: field === 'description' ? 'short' : 'detailed' });
      let c = res.data?.content || '';
      if (c.startsWith('"') && c.endsWith('"')) c = c.slice(1, -1);
      if (!c) throw new Error('empty');
      if (field === 'description') onDesc(c); else set('detailed_description')(c);
    } catch (_) {
      setAiErr('הניסוח עם AI לא הצליח. נסו שוב בעוד רגע.');
    } finally {
      setAi((x) => ({ ...x, [field]: false }));
    }
  };

  return (
    <>
      <ScreenHead headRef={headRef} title="נתחיל מהעסק" sub="רק מה שצריך כדי לפרסם. את כל השאר אפשר להוסיף אחר כך." />
      <Section icon={Contact} title="פרטים ויצירת קשר">
        <div id="f-name" onFocus={() => setFocus('name')}>
          <FloatInput label="שם העסק" icon={Store} value={form.name} onChange={set('name')} maxLength={80} invalid={tried && form.name.trim().length < 2} />
        </div>
        {form.phones.map((p, i) => (
          <div key={i} id={i === 0 ? 'f-phone' : undefined} onFocus={() => setFocus(i === 0 ? 'phone' : null)} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <FloatInput className="w-full sm:w-[290px]" label={i === 0 ? 'טלפון' : 'טלפון נוסף'} icon={Phone} type="tel" dir="ltr" inputMode="tel" value={p.number} onChange={(v) => setPhone(i, { number: v })} invalid={i === 0 && firstInvalid} />
              {i === 0 && form.phones.length < 3 && (
                <button type="button" onClick={() => setForm((f) => ({ ...f, phones: [...f.phones, { number: '', has_whatsapp: false }] }))} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4">
                  <Plus className="h-4 w-4" />מספר נוסף
                </button>
              )}
              {i > 0 && (
                <button type="button" aria-label="הסרת המספר" onClick={() => setForm((f) => ({ ...f, phones: f.phones.filter((_, j) => j !== i) }))} className="rounded-full p-2 text-[var(--ds-danger)] hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              )}
            </div>
            <label className={cn('flex cursor-pointer items-center gap-3 rounded-[12px] border px-4 py-3', p.has_whatsapp ? 'border-[rgba(79,191,38,0.45)] bg-[#eaf7e4]' : 'border-[rgba(17,69,122,0.15)] bg-white')}>
              <input type="checkbox" checked={!!p.has_whatsapp} onChange={(e) => setPhone(i, { has_whatsapp: e.target.checked })} className="h-5 w-5 shrink-0 accent-[var(--ds-green)]" />
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ds-green)] text-white"><MessageCircle className="h-4 w-4" /></span>
              <span className="text-[14px] text-[var(--ds-green-text)]"><b>יש וואטסאפ במספר הזה</b> · לקוחות יוכלו לשלוח הודעה בלחיצה</span>
            </label>
          </div>
        ))}
      </Section>

      <Section icon={FileText} title="על העסק">
        <div id="f-desc" onFocus={() => setFocus('description')}>
          <FloatInput label="תיאור קצר" icon={AlignRight} value={form.description} onChange={onDesc} invalid={tried && (w < 3)}
            end={<AiChip busy={ai.description} onClick={() => generate('description')}>לנסח לי</AiChip>}
            hint={<span className={w >= SHORT_MAX ? 'font-bold text-[#b88a00]' : ''}>יוצג בכרטיס העסק · {w}/{SHORT_MAX} מילים{w >= SHORT_MAX ? ' · הגעתם למקסימום' : ''}</span>} />
        </div>
        <div id="f-detailed" onFocus={() => setFocus('detailed')} className="flex flex-col gap-1.5">
          <div className={cn('relative rounded-[12px] border bg-white', tried && words(form.detailed_description.replace(/<[^>]+>/g, ' ')) < 8 ? 'border-[#f08a3c]' : 'border-[rgba(17,69,122,0.2)]')}>
            <span className="absolute -top-2.5 right-3 z-[1] bg-white px-1 text-[12px] text-[var(--ds-ink-muted)]">תיאור מפורט על העסק</span>
            <div className="absolute left-3 top-2 z-[2]"><AiChip busy={ai.detailed_description} onClick={() => generate('detailed_description')}>לכתוב תיאור מלא עם AI</AiChip></div>
            <div dir="rtl" translate="no" className="v2-quill">
              <ReactQuill theme="snow" value={form.detailed_description} onChange={set('detailed_description')} modules={quillModules} formats={quillFormats}
                placeholder="מה אתם עושים, למי, ומה מיוחד בכם. שניים עד ארבעה משפטים." />
            </div>
          </div>
          <div className="px-1 text-[12.5px] text-[var(--ds-ink-muted)]">יוצג בדף העסק. שניים עד ארבעה משפטים: מה אתם מציעים, למי, ומה מיוחד בכם.</div>
        </div>
        {aiErr && <p className="text-[13px] text-[var(--ds-danger)]">{aiErr}</p>}
        <Strip tone="blue">המייל שלכם לא מוצג באתר. פניות מגיעות דרך כפתור "שליחת הודעה" בדף העסק, ישר למייל של החשבון.</Strip>
      </Section>
    </>
  );
}

// ---------- step 2 · תחום ומיקום ----------

function Step2({ form, set, setForm, tried, supers, headRef }) {
  const [phase, setPhase] = useState(form.main_category ? 'sub' : 'main');
  const [q, setQ] = useState('');
  const [openTags, setOpenTags] = useState((form.categories || []).some((c) => c !== form.sub_category) && false);
  const [openComm, setOpenComm] = useState(false);
  const communityOptions = useCommunities();
  const sc = supers.find((s) => s.name === form.main_category);
  const subs = [...(sc?.sub_categories || [])].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he'));
  const subNames = subs.map((s) => s.name);
  const chosenSubs = form.categories.filter((c) => subNames.includes(c));
  const tags = form.categories.filter((c) => !subNames.includes(c));

  const pickMain = (s) => {
    if (s.name === form.main_category) { setPhase('sub'); setQ(''); return; } // same choice again: keep the sub-categories
    setForm((f) => ({ ...f, main_category: s.name, sub_category: '', categories: f.categories.filter((c) => !(sc?.sub_categories || []).some((x) => x.name === c)) }));
    setPhase('sub'); setQ('');
  };
  const toggleSub = (name) => setForm((f) => {
    const on = f.categories.includes(name);
    const cats = on ? f.categories.filter((c) => c !== name) : [...f.categories, name];
    const remaining = cats.filter((c) => subNames.includes(c));
    return { ...f, categories: cats, sub_category: on ? (f.sub_category === name ? remaining[0] || '' : f.sub_category) : (f.sub_category || name) };
  });
  const setKind = (k) => set('kind')(k); // what was filled for another kind stays in the form; toPayload saves only what fits the kind
  const toggleArea = (a) => setForm((f) => {
    if (a === 'ארצי') return { ...f, areas: f.areas.includes('ארצי') ? [] : ['ארצי'] };
    const has = f.areas.includes(a);
    return { ...f, areas: has ? f.areas.filter((x) => x !== a) : [...f.areas.filter((x) => x !== 'ארצי'), a] };
  });
  const cityAreas = form.areas.filter((a) => !REGIONS.includes(a));

  const list = (phase === 'main' ? [...supers].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he')) : subs).filter((x) => !q.trim() || x.name.includes(q.trim()));

  const areaPicker = (
    <div id="f-areas" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {REGIONS.map((r) => <ChoiceChip key={r} on={form.areas.includes(r)} onClick={() => toggleArea(r)}>{regionLabel(r)}</ChoiceChip>)}
        {cityAreas.map((c) => (
          <span key={c} className="inline-flex h-10 items-center gap-1 rounded-full bg-[var(--ds-blue)] pe-2 ps-4 text-[14px] font-bold text-white">
            {c}<button type="button" aria-label={`הסרת ${c}`} onClick={() => setForm((f) => ({ ...f, areas: f.areas.filter((x) => x !== c) }))} className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"><X className="h-3.5 w-3.5" /></button>
          </span>
        ))}
      </div>
      {!form.areas.includes('ארצי') && (
        <div className="max-w-[320px]"><CityPick label="הוספת עיר" clearOnPick value="" onChange={(c) => c && setForm((f) => ({ ...f, areas: f.areas.includes(c) ? f.areas : [...f.areas, c] }))} /></div>
      )}
    </div>
  );

  return (
    <>
      <ScreenHead headRef={headRef} title="במה אתם עוסקים, ואיפה?" sub="כך לקוחות ימצאו אתכם בחיפוש ובסינון." />
      <Section icon={Tag} title="תחום העסק" sub="קודם תחום ראשי, ואז תת-תחום" id="f-category">
        <div className="flex flex-wrap items-center gap-2">
          {form.main_category ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(79,191,38,0.45)] bg-[#eaf7e4] py-1.5 pe-4 ps-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ds-green)] text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>
              <span className="text-[14px]"><span className="block text-[11px] text-[var(--ds-green-text)]">תחום ראשי</span><b className="text-[var(--ds-green-text)]">{form.main_category}</b></span>
              <button type="button" onClick={() => { setPhase('main'); setQ(''); }} className="ms-2 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--ds-blue)] underline"><Repeat className="h-3.5 w-3.5" />החלפה</button>
            </span>
          ) : (
            <span className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--ds-yellow)] px-4 text-[14px] font-black text-[var(--ds-blue)]"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white">1</span>תחום ראשי</span>
          )}
          <ChevronLeft className="h-4 w-4 text-[var(--ds-ink-muted)]" />
          <span className={cn('inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-black', form.main_category && phase === 'sub' ? (chosenSubs.length ? 'border border-[rgba(79,191,38,0.45)] bg-[#eaf7e4] text-[var(--ds-green-text)]' : 'animate-[pulse_1.2s_ease-in-out_1] bg-[var(--ds-yellow)] text-[var(--ds-blue)]') : 'border border-[rgba(17,69,122,0.15)] bg-white text-[var(--ds-ink-muted)]')}>
            <span className={cn('flex h-7 w-7 items-center justify-center rounded-full', chosenSubs.length ? 'bg-[var(--ds-green)] text-white' : 'bg-[var(--ds-blue)] text-white')}>{chosenSubs.length ? <Check className="h-4 w-4" strokeWidth={3} /> : 2}</span>
            {form.main_category && !chosenSubs.length ? 'עוד בחירה אחת · תת-תחום' : 'תת-תחום'}
          </span>
        </div>

        <div key={phase} className={cn('flex flex-col gap-4 rounded-[18px] p-4 sm:p-5 animate-in fade-in slide-in-from-left-4 duration-300', phase === 'sub' ? 'border-2 border-[var(--ds-yellow)] bg-[#fffbeb] shadow-[0_10px_30px_rgba(251,196,3,0.18)]' : 'border border-[rgba(17,69,122,0.12)] bg-white')}>
          {phase === 'sub' && (
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Hand className="h-[18px] w-[18px]" /></span>
              <div>
                <h4 className="text-[18px] font-black text-[var(--ds-blue)]">עכשיו בחרו תת-תחום ב"{form.main_category}"</h4>
                <p className="mt-0.5 text-[13px] text-[var(--ds-ink-subtle)]">התת-תחום הוא מה שמופיע בכרטיס העסק ובסינון. בלי תת-תחום, לקוחות שמסננים לא יגיעו אליכם.</p>
                <p className="mt-1.5 text-[12.5px] text-[var(--ds-ink-muted)]"><span className="me-1.5 rounded-full bg-[var(--ds-blue)] px-2 py-0.5 text-[11px] font-bold text-white">חובה</span>אפשר לבחור כמה</p>
              </div>
            </div>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ds-ink-muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={phase === 'main' ? 'חיפוש תחום...' : 'חיפוש ברשימה...'}
              className="h-11 w-full rounded-[12px] border border-[rgba(17,69,122,0.18)] bg-white pe-3 ps-10 text-[15px] outline-none focus:border-[var(--ds-blue)]" />
          </div>
          {supers.length === 0 ? <Loader2 className="h-5 w-5 animate-spin text-[var(--ds-blue)]" /> : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {list.map((x) => {
                const on = phase === 'main' ? form.main_category === x.name : form.categories.includes(x.name);
                return (
                  <button key={x.id || x.name} type="button" aria-pressed={on} onClick={() => (phase === 'main' ? pickMain(x) : toggleSub(x.name))}
                    className={cn('flex min-h-[46px] items-center gap-2 rounded-[12px] border px-3 py-2 text-start text-[14px] font-bold transition-colors',
                      on ? 'border-[var(--ds-blue)] bg-[var(--ds-blue)] text-white' : 'border-[rgba(17,69,122,0.15)] bg-white text-[var(--ds-blue)] hover:border-[var(--ds-blue)]')}>
                    {phase === 'sub' && <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full', on ? 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]' : 'border-2 border-[rgba(17,69,122,0.25)]')}>{on && <Check className="h-3 w-3" strokeWidth={3.5} />}</span>}
                    {x.name}
                  </button>
                );
              })}
            </div>
          )}
          {phase === 'sub' && chosenSubs.length > 0 && <p className="flex items-center gap-2 text-[14px] font-bold text-[var(--ds-green-text)]"><Check className="h-4 w-4" strokeWidth={3} />נבחרו {chosenSubs.length}: {chosenSubs.join(', ')}</p>}
          {phase === 'sub' && subs.length === 0 && <p className="text-[14px] text-[var(--ds-ink-muted)]">בתחום הזה אין תתי-תחומים. אפשר להחליף תחום ראשי.</p>}
        </div>
      </Section>

      <Section icon={MapPin} title="איך ואיפה לקוחות מקבלים את השירות" sub="בחרו את הסוג, והשדות שמתחת יתאימו את עצמם.">
        <div id="f-kind" className="grid gap-2 sm:grid-cols-2">
          {KINDS.map((k) => {
            const on = form.kind === k.id;
            const Icon = k.id === 'store' ? Store : k.id === 'office' ? Briefcase : k.id === 'field' ? Truck : Monitor;
            return (
              <button key={k.id} type="button" aria-pressed={on} onClick={() => setKind(k.id)}
                className={cn('flex items-center gap-3 rounded-[14px] border-2 px-3.5 py-3 text-start transition-colors',
                  on ? 'border-[var(--ds-yellow)] bg-[#fffbeb]' : tried && !form.kind ? 'border-[#f08a3c] bg-white' : 'border-[rgba(17,69,122,0.15)] bg-white hover:border-[rgba(17,69,122,0.4)]')}>
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', on ? 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]' : 'bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]')}><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><b className="block text-[15px] text-[var(--ds-blue)]">{k.title}</b><span className="text-[12.5px] text-[var(--ds-ink-muted)]">{k.sub}</span></span>
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', on ? 'bg-[var(--ds-blue)] text-white' : 'border-2 border-[rgba(17,69,122,0.25)]')}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
              </button>
            );
          })}
        </div>

        {(form.kind === 'store' || form.kind === 'office') && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div id="f-city"><CityPick value={form.city} onChange={set('city')} invalid={tried && !form.city} /></div>
              <div id="f-street" className="flex gap-2">
                <div className="min-w-0 flex-1"><StreetPick city={form.city} value={form.street} onChange={set('street')} invalid={tried && !form.street?.trim()} /></div>
                <FloatInput className="w-[92px]" label="מספר" value={form.number} onChange={set('number')} maxLength={8} inputMode="numeric" />
              </div>
            </div>
            <div className="flex flex-col gap-3 rounded-[14px] border border-[rgba(17,69,122,0.15)] bg-white px-4 py-3">
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" checked={!!form.extra} onChange={(e) => set('extra')(e.target.checked)} className="h-5 w-5 accent-[var(--ds-blue)]" />
                {form.kind === 'store' ? <Truck className="h-5 w-5 text-[var(--ds-blue)]" /> : <Route className="h-5 w-5 text-[var(--ds-blue)]" />}
                <b className="text-[15px] text-[var(--ds-blue)]">{form.kind === 'store' ? 'שולחים גם משלוחים' : 'מגיעים גם ללקוחות (ביקורי בית)'}</b>
                <span className="text-[13px] text-[var(--ds-ink-muted)]">לא חובה</span>
              </label>
              {form.extra && <><p className="text-[13px] text-[var(--ds-ink-muted)]">{form.kind === 'store' ? 'לאן שולחים?' : 'לאן מגיעים?'}</p>{areaPicker}</>}
            </div>
          </>
        )}
        {form.kind === 'field' && (
          <div className="flex flex-col gap-2 rounded-[14px] border border-[rgba(17,69,122,0.15)] bg-white px-4 py-4">
            <b className="text-[15px] text-[var(--ds-blue)]">לאן אתם מגיעים?</b>
            <p className="text-[13px] text-[var(--ds-ink-muted)]">לא צריך כתובת. בוחרים אזורים או ערים, ואפשר כמה.</p>
            {areaPicker}
            {tried && !form.areas.length && <p className="text-[13px] font-bold text-[#c2570c]">בחרו לפחות אזור אחד</p>}
          </div>
        )}
        {form.kind === 'remote' && (
          <Strip tone="green" icon={Check} title="אין כאן מה למלא">השירות ניתן מרחוק, ולכן לא צריך כתובת או אזור שירות. העסק יופיע לגולשים מכל הארץ.</Strip>
        )}
      </Section>

      <Section icon={Plus} title="אפשר להוסיף עכשיו או אחר כך" sub="לא חובה">
        <Collapsible open={openTags} setOpen={setOpenTags} icon={Tag} title="תגיות לחיפוש" sub="מילים שלקוחות מקלידים, למשל: שיפוצים, אינסטלציה דחופה">
          <TagPicker options={[]} value={tags} addPlaceholder="הקלידו תגית ולחצו Enter"
            onChange={(next) => setForm((f) => ({ ...f, categories: [...f.categories.filter((c) => subNames.includes(c)), ...next] }))} />
        </Collapsible>
        <Collapsible open={openComm} setOpen={setOpenComm} icon={Users} title="קהילות" sub='כדי שגולשים יגלו אתכם בסינון לפי קהילה וב"מה חדש"'>
          <TagPicker options={communityOptions} value={form.communities} onChange={set('communities')} allLabel="הכל" addPlaceholder="קהילה שלא ברשימה? הקלידו והוסיפו" />
        </Collapsible>
      </Section>
    </>
  );
}

function Collapsible({ open, setOpen, icon: Icon, title, sub, children }) {
  return (
    <div className="rounded-[14px] border border-dashed border-[rgba(17,69,122,0.25)] bg-white">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3.5 text-start">
        <Icon className="h-5 w-5 shrink-0 text-[var(--ds-blue)]" />
        <span className="min-w-0 flex-1"><b className="block text-[15px] text-[var(--ds-blue)]">{title}</b><span className="text-[12.5px] text-[var(--ds-ink-muted)]">{sub}</span></span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]">{open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</span>
      </button>
      {open && <div className="border-t border-[rgba(17,69,122,0.1)] px-4 py-4">{children}</div>}
    </div>
  );
}

// ---------- step 3 · תמונות ותקנון ----------

const pdfLabel = (main) => (/מסעד|אוכל|קייטרינג/.test(main || '') ? 'תפריט (PDF)' : /קניות|אופנה|חנות|מוצר/.test(main || '') ? 'קטלוג מוצרים (PDF)' : 'מחירון / קטלוג (PDF)');

function Step3({ form, set, setForm, tried, consent, setConsent, draftId, headRef }) {
  const [up, setUp] = useState(null); // 'images' | 'pdf' | 'video'
  const [err, setErr] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const topic = topicCoverFor(form);
  const own = form.image_urls.filter((u) => !isTopicCover(u));

  const upload = async (file) => (await base44.integrations.Core.UploadFile({ file })).file_url;

  const addImages = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    const room = MAX_PAGE_IMAGES - own.length;
    if (!files.length) return;
    if (room <= 0) { setErr(`אפשר להעלות עד ${MAX_PAGE_IMAGES} תמונות.`); return; }
    setUp('images'); setErr('');
    const urls = [];
    for (const f of files.slice(0, room)) { try { urls.push(await upload(f)); } catch (_) { setErr('אחת התמונות לא עלתה. נסו שוב.'); } }
    setForm((x) => ({ ...x, image_urls: [...x.image_urls.filter((u) => !isTopicCover(u)), ...urls] }));
    setUp(null);
  };
  const removeImage = (url) => setForm((x) => ({ ...x, image_urls: x.image_urls.filter((u) => u !== url) }));
  const makeCover = (url) => setForm((x) => ({ ...x, image_urls: [url, ...x.image_urls.filter((u) => u !== url)] }));

  const addPdf = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/pdf/i.test(file.type)) { setErr('אפשר להעלות רק קובץ PDF.'); return; }
    setUp('pdf'); setErr('');
    try {
      const url = await upload(file);
      setForm((x) => ({ ...x, pdf_files: [...x.pdf_files, { url, name: file.name.replace(/\.pdf$/i, ''), original_filename: file.name }] }));
    } catch (_) { setErr('הקובץ לא עלה. נסו שוב.'); } finally { setUp(null); }
  };
  const addVideo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) { setErr('אפשר להעלות רק קובץ וידאו.'); return; }
    const probeUrl = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = async () => {
      URL.revokeObjectURL(probeUrl);
      if (!(v.duration <= 120)) { setErr('אפשר להעלות סרטון של עד 2 דקות.'); return; }
      setUp('video'); setErr('');
      try { set('business_video_url')(await upload(file)); } catch (_) { setErr('הסרטון לא עלה. נסו שוב.'); } finally { setUp(null); }
    };
    v.onerror = () => { URL.revokeObjectURL(probeUrl); setErr('לא הצלחנו לקרוא את הסרטון. נסו קובץ אחר.'); };
    v.src = probeUrl;
  };

  const generateLogo = async () => {
    setErr(''); setLogoBusy(true);
    try {
      const res = await base44.functions.invoke('generateBusinessLogo', { name: form.name, description: form.description });
      if (!res.data?.url) throw new Error('no url');
      set('logo_url')(res.data.url);
    } catch (_) { setErr('יצירת הלוגו לא הצליחה. נסו שוב בעוד רגע.'); } finally { setLogoBusy(false); }
  };

  // the search card, exactly as BusinessCard shows it
  const preview = useMemo(() => ({
    id: draftId || 'preview', ...toPayload(form), image_urls: own.length ? own : [topic], is_active: true,
  }), [form, draftId, own, topic]);

  const otherOn = form.referral === 'אחר';

  return (
    <>
      <ScreenHead headRef={headRef} title="תמונות, וזהו" sub="תמונות עוזרות ללקוחות לבחור בכם. אפשר גם לדלג ולהוסיף אחר כך." />

      <Section icon={ImageIcon} title="לוגו ותמונות" sub="לא חובה · אפשר להוסיף גם אחר כך">
        <div className="flex items-stretch gap-3">
          <div className="flex w-[104px] shrink-0 flex-col items-center gap-1.5">
            <LogoTile value={form.logo_url} onChange={set('logo_url')} />
            <span className="text-[12px] text-[var(--ds-ink-muted)]">לא חובה</span>
            <button type="button" onClick={generateLogo} disabled={logoBusy || !form.name.trim()} className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--ds-blue)] underline underline-offset-2 disabled:opacity-50">
              {logoBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}{logoBusy ? 'יוצרים…' : 'לוגו עם AI'}
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addImages(e.dataTransfer.files); }}
              className={cn('flex min-h-[104px] gap-2 overflow-x-auto rounded-[16px] border-2 border-dashed p-2.5', drag ? 'border-[var(--ds-blue)] bg-[var(--ds-surface-blue)]' : 'border-[rgba(17,69,122,0.2)] bg-[#f7f9fc]')}>
              {own.map((u, i) => (
                <div key={u} className={cn('group relative h-[84px] w-[104px] shrink-0 overflow-hidden rounded-[10px] ring-2', i === 0 ? 'ring-[var(--ds-yellow)]' : 'ring-transparent')}>
                  <img src={u} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute right-1.5 top-1.5 rounded-full bg-[var(--ds-blue)] px-2 py-0.5 text-[10.5px] font-bold text-white">תמונה ראשית</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/55 to-transparent p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    {i > 0 ? <button type="button" onClick={() => makeCover(u)} className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-[var(--ds-blue)]">לראשית</button> : <span />}
                    <button type="button" aria-label="מחיקת התמונה" onClick={() => removeImage(u)} className="rounded-full bg-white p-1 text-[var(--ds-danger)]"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
              {own.length < MAX_PAGE_IMAGES && (
                <label className={cn('flex h-[84px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-[rgba(17,69,122,0.15)] bg-white text-[13px] font-bold text-[var(--ds-blue)] hover:border-[var(--ds-blue)]', own.length ? 'w-[84px]' : 'w-full')}>
                  {up === 'images' ? <Loader2 className="h-5 w-5 animate-spin" /> : own.length ? <Plus className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                  {up === 'images' ? 'מעלים…' : own.length ? 'עוד' : 'העלאת תמונות · אפשר כמה יחד'}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addImages(e.target.files); e.target.value = ''; }} disabled={!!up} />
                </label>
              )}
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--ds-ink-subtle)]">
              <b className="block text-[var(--ds-blue)]">גודל מומלץ (בפיקסלים)</b>
              <span className="block">תמונה ראשית: 1600×1000, לרוחב</span>
              <span className="block">שאר התמונות: 1240×1754, לאורך (A4)</span>
            </p>
            <p className="mt-1 text-[12px] text-[var(--ds-ink-muted)]">גוררים לכאן או לוחצים · עד {MAX_PAGE_IMAGES} תמונות · לא חובה{!own.length ? ' · בלי תמונות הכרטיס מציג תמונת נושא של התחום' : ''}</p>
          </div>
        </div>
        <p className="text-[12.5px] leading-relaxed text-[var(--ds-ink-subtle)]">האתר משרת את הקהילה החרדית, ולכן <b className="text-[var(--ds-blue)]">אין להעלות תמונות שמופיעות בהן נשים או ילדות מעל גיל 3</b>. תמונות כאלה יוסרו מהדף.</p>
      </Section>

      <Section icon={FileText} title="קטלוג וסרטון" sub="לא חובה">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-[14px] border border-[rgba(17,69,122,0.15)] bg-white p-3.5">
            <div className="flex items-center gap-2.5"><FileText className="h-5 w-5 text-[var(--ds-blue)]" /><b className="text-[15px] text-[var(--ds-blue)]">{pdfLabel(form.main_category)}</b></div>
            {form.pdf_files.map((p, i) => (
              <div key={p.url} className="flex items-center gap-2 rounded-[10px] bg-[var(--ds-surface-blue)] px-2.5 py-1.5">
                <input value={p.name || ''} onChange={(e) => setForm((x) => ({ ...x, pdf_files: x.pdf_files.map((f, j) => (j === i ? { ...f, name: e.target.value } : f)) }))} className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-[var(--ds-blue)] outline-none" aria-label="שם הקובץ" />
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-[12px] font-bold text-[var(--ds-blue)] underline"><Eye className="inline h-3.5 w-3.5" /></a>
                <button type="button" aria-label="מחיקת הקובץ" onClick={() => setForm((x) => ({ ...x, pdf_files: x.pdf_files.filter((_, j) => j !== i) }))} className="text-[var(--ds-danger)]"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {form.pdf_files.length < 3 && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 self-start text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4">
                {up === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{up === 'pdf' ? 'מעלים…' : 'הוספה'}
                <input type="file" accept="application/pdf" className="hidden" onChange={addPdf} disabled={!!up} />
              </label>
            )}
          </div>
          <div className="flex flex-col gap-2 rounded-[14px] border border-[rgba(17,69,122,0.15)] bg-white p-3.5">
            <div className="flex items-center gap-2.5"><Video className="h-5 w-5 text-[var(--ds-blue)]" /><b className="text-[15px] text-[var(--ds-blue)]">סרטון על העסק</b><span className="text-[12.5px] text-[var(--ds-ink-muted)]">עד 2 דקות</span></div>
            {form.business_video_url ? (
              <div className="flex items-center gap-2">
                <video src={form.business_video_url} className="h-14 w-24 rounded-[8px] bg-black object-cover" muted />
                <button type="button" onClick={() => set('business_video_url')('')} className="text-[13px] font-bold text-[var(--ds-danger)] underline">הסרה</button>
              </div>
            ) : (
              <label className="inline-flex cursor-pointer items-center gap-1.5 self-start text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4">
                {up === 'video' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{up === 'video' ? 'מעלים…' : 'העלאת סרטון'}
                <input type="file" accept="video/*" className="hidden" onChange={addVideo} disabled={!!up} />
              </label>
            )}
          </div>
        </div>
        {err && <p className="text-[13px] text-[var(--ds-danger)]">{err}</p>}
      </Section>

      <Section icon={Eye} title="כך תופיעו בחיפוש" sub="ככה הכרטיס נראה בתוצאות החיפוש ובדפי התחום">
        <div className="flex flex-col items-center gap-4 rounded-[18px] bg-[var(--ds-surface-blue)] p-5 sm:flex-row sm:items-start">
          <div className="pointer-events-none w-full max-w-[300px] select-none" aria-hidden><BusinessCard business={preview} /></div>
          <p className="text-[14px] leading-relaxed text-[var(--ds-ink-subtle)] sm:pt-6"><b className="block text-[var(--ds-blue)]">הכרטיס מתעדכן תוך כדי.</b>התמונה הראשונה, השם, התיאור הקצר והתחום, עם כפתורי חיוג ווואטסאפ.</p>
        </div>
      </Section>

      <Section icon={Route} title="איך הגעתם אלינו?" sub="חובה · בחירה אחת · עוזר לנו להבין מאיפה מגיעים בעלי עסקים" id="f-referral">
        <div className="flex flex-wrap gap-2">
          {REFERRALS.map((r) => <ChoiceChip key={r} on={form.referral === r} onClick={() => set('referral')(r)} className={tried && !form.referral ? 'border-[#f08a3c]' : ''}>{r}</ChoiceChip>)}
        </div>
        {otherOn && <FloatInput className="max-w-[420px]" label="מאיפה?" value={form.referral_other} onChange={set('referral_other')} maxLength={80} invalid={tried && !form.referral_other.trim()} autoFocus />}
      </Section>

      <div id="f-consent" className="pt-2">
        <label className={cn('flex cursor-pointer items-start gap-3 rounded-[14px] border bg-white p-4', tried && !consent ? 'border-[#f08a3c]' : 'border-[rgba(17,69,122,0.15)]')}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[var(--ds-blue)]" />
          <span className="text-[15px] font-bold leading-relaxed text-[var(--ds-blue)]">
            קראתי ואני מסכים/ה ל<Link to={createPageUrl('TermsOfService')} target="_blank" className="underline underline-offset-2">תקנון</Link> ול<Link to={createPageUrl('PrivacyPolicy')} target="_blank" className="underline underline-offset-2">מדיניות הפרטיות</Link>
          </span>
        </label>
      </div>
    </>
  );
}

