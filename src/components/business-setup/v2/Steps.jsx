import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, CheckCircle2, Clock, Crown, Loader2, Tag } from 'lucide-react';
import { DealsEditor } from '@/components/page-editor/RecordsEditors';
import { Stepper, ScreenHead, Strip, NavRow } from './kit';
import { PART_A_STEPS } from './PartA';
import { LiveThumb, TEMPLATES, pageKindOf } from './PartB';
import { createBusinessUrl } from '@/components/business/businessSlug';

// The screens between part A and part B: deal (optional) → plan & send (PlanSelectionStep, in the wizard)
// → email verification (only if not verified) → "הידד" with the landing-page offer.

export function Shell({ line, done = true, onExit, exitLabel = 'שמירה כטיוטה ויציאה', children, wide }) {
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  return (
    <div dir="rtl" className="ds-root">
      <div className="flex items-center justify-end px-1 pb-3">
        {onExit && <button type="button" onClick={onExit} className="text-[13px] font-semibold text-[var(--ds-ink-muted)] underline underline-offset-4 hover:text-[var(--ds-blue)]">{exitLabel}</button>}
      </div>
      <Stepper steps={PART_A_STEPS} current={4} allDone={done} line={line} />
      <div className={wide ? 'mx-auto w-full max-w-[1000px] pt-8' : 'mx-auto w-full max-w-[720px] pt-8'}>{children}</div>
    </div>
  );
}

export function DealStep({ business, onNext, onSkip, onBack, onExit }) {
  const headRef = useRef(null);
  useEffect(() => { setTimeout(() => headRef.current?.focus({ preventScroll: true }), 300); }, []);
  return (
    <Shell line="כל הפרטים מולאו" onExit={onExit}>
      <Strip tone="green" icon={CheckCircle2} title="כל הפרטים נשמרו" className="mb-7">עוד שני צעדים קצרים: מבצע (לא חובה) ובחירת מסלול, ושם שולחים לאישור.</Strip>
      <ScreenHead headRef={headRef} title="יש לכם מבצע? זה הזמן להוסיף" sub='המבצע מופיע בדף העסק וב"מבצעים חדשים" בדף הבית. לא חובה, ואפשר להוסיף גם אחר כך מהדשבורד.' />
      <div className="flex items-start gap-3 pb-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]"><Tag className="h-[18px] w-[18px]" /></span>
        <div>
          <h3 className="text-[18px] font-black text-[var(--ds-blue)]">מבצע או חידוש</h3>
          <p className="mt-0.5 text-[13px] text-[var(--ds-ink-muted)]">נשמר עם העסק ומתפרסם יחד איתו אחרי האישור.</p>
        </div>
      </div>
      <DealsEditor business={business} />
      <NavRow onNext={onNext} nextLabel="המשך לבחירת מסלול" onBack={onBack}
        secondary={<button type="button" onClick={onSkip} className="text-[15px] font-semibold text-[var(--ds-blue)] underline underline-offset-4">דילוג · אין לי מבצע כרגע</button>} />
    </Shell>
  );
}

const BRAND = ['#fbc403', '#11457a', '#4fbf26', '#ffffff'];
function burst() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const base = { colors: BRAND, disableForReducedMotion: true, zIndex: 60 };
  confetti({ ...base, particleCount: 110, spread: 75, startVelocity: 48, origin: { x: 0.5, y: 0.35 } });
  setTimeout(() => {
    confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.6 } });
    confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.6 } });
  }, 280);
}

export function Celebrate({ business, busy, error, onUpgrade, onFinish }) {
  useEffect(() => { burst(); }, []);
  const kind = pageKindOf(business);
  const url = business?.id ? createBusinessUrl(business.id, business.name || '') : null;
  return (
    <Shell line="הכול נשלח!">
      <div className="relative overflow-hidden rounded-[24px] bg-[var(--ds-surface-cream)] px-6 py-10 text-center">
        <div className="text-[56px] font-black leading-none text-[var(--ds-blue)] sm:text-[72px]">הידד!</div>
        <h2 className="mt-4 text-[22px] font-black text-[var(--ds-blue)] sm:text-[24px]">העסק נשלח לפרסום</h2>
      </div>
      <div className="mt-4 flex items-center gap-4 rounded-[18px] bg-[var(--ds-blue)] px-5 py-4 text-white">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Clock className="h-5 w-5" /></span>
        <div><b className="block text-[16px]">העסק יעלה לאוויר רק אחרי אישור מנהל המערכת</b><span className="text-[14px] text-white/85">נעדכן אתכם במייל ברגע שהעסק יאושר ויופיע באתר.</span></div>
      </div>

      <div className="mt-6 rounded-[22px] border-2 border-[var(--ds-yellow)] bg-white p-5 shadow-[0_10px_30px_rgba(17,69,122,0.08)] sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row-reverse md:items-center">
          <div className="grid shrink-0 grid-cols-2 gap-2 md:w-[260px]" aria-hidden>
            {TEMPLATES[kind].map((t) => <div key={t.id} className="overflow-hidden rounded-[10px] ring-1 ring-[rgba(17,69,122,0.15)]"><LiveThumb url={url} template={t.id} /></div>)}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fffbeb] px-3 py-1 text-[12.5px] font-bold text-[var(--ds-blue)] ring-1 ring-[rgba(251,196,3,0.6)]"><Crown className="h-3.5 w-3.5 text-[#c99a00]" />ללא עלות נוספת</span>
            <h3 className="mt-3 text-[22px] font-black text-[var(--ds-blue)]">רוצים דף נחיתה מלא לעסק?</h3>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--ds-ink-subtle)]">דף נחיתה מציג את העסק במלואו: {kind === 'sales' ? 'מוצרים עם מחירים, יתרונות ומבצעים' : 'למי השירות מתאים, יתרונות ותהליך העבודה'}, ועיצוב לבחירה. אפשר לשלוח אותו ללקוחות ולהשתמש בו לשיווק.</p>
            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--ds-ink-muted)]"><Clock className="h-3.5 w-3.5" />2 שלבים קצרים · כמה דקות · אפשר לעצור באמצע</p>
          </div>
        </div>
        {error && <p className="mt-4 rounded-[12px] bg-[#fdecec] px-4 py-3 text-[14px] text-[var(--ds-danger)]">{error}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={onUpgrade} disabled={busy} className="ds-btn-clouds inline-flex h-[52px] items-center gap-2.5 rounded-full bg-[var(--ds-blue)] px-7 text-[16px] font-black text-white disabled:opacity-60">
            <Crown className="h-5 w-5 text-[var(--ds-yellow)]" />אני רוצה לשדרג לדף נחיתה<ArrowLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={onFinish} disabled={busy} className="inline-flex h-[52px] items-center gap-2 rounded-full border-2 border-[var(--ds-blue)] bg-white px-7 text-[16px] font-bold text-[var(--ds-blue)] disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}לסיים כאן
          </button>
        </div>
        <p className="mt-3 text-[12.5px] text-[var(--ds-ink-muted)]">אפשר לשדרג גם אחר כך, מהדשבורד.</p>
      </div>
    </Shell>
  );
}
