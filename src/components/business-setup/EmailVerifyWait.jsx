import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dot } from '@/components/ds';

// Waiting for the email-verification click (between step 2 and step 3 of a new business).
// The wizard polls in the background and moves on by itself; this screen only has to say what to do.
// Redesigned in the מ׳חדש language (23.11.2026): an envelope, three short steps, a live status line.

const STEPS = [
  ['פותחים את המייל', 'מאת מ׳חדש, עם הנושא "אמת את כתובת המייל שלך"'],
  ['לוחצים על הכפתור הכחול', '"לחץ כאן לאימות המייל"'],
  ['חוזרים לכאן', 'הדף ממשיך לבד לשלב הבא'],
];

function Envelope() {
  return (
    <div aria-hidden className="relative h-[118px] w-[164px] shrink-0 rotate-[-6deg]">
      <div className="absolute inset-0 rounded-[14px] bg-white shadow-[0_14px_34px_rgba(17,69,122,0.16)] ring-1 ring-[rgba(17,69,122,0.08)]" />
      {/* flap */}
      <div className="absolute inset-x-0 top-0 h-[64px] rounded-t-[14px] bg-[var(--ds-yellow)] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
      {/* lines of the letter */}
      <div className="absolute bottom-[18px] right-[22px] flex flex-col items-end gap-[7px]">
        <span className="block h-[6px] w-[78px] rounded-full bg-[var(--ds-surface-blue)]" />
        <span className="block h-[6px] w-[52px] rounded-full bg-[var(--ds-surface-blue)]" />
      </div>
      {/* "new mail" badge */}
      <span className="absolute -left-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ds-blue)] text-[15px] font-black text-white ring-4 ring-[var(--ds-surface-cream)]">1</span>
    </div>
  );
}

export default function EmailVerifyWait({ email, sending, onResend }) {
  const [resent, setResent] = useState(null); // null | 'ok' | 'fail'

  const resend = async () => {
    setResent(null);
    const ok = await onResend();
    setResent(ok ? 'ok' : 'fail');
  };

  return (
    <div dir="rtl" className="ds-root mx-auto max-w-[720px] py-6">
      <div className="overflow-hidden rounded-[var(--ds-r-xl)] bg-[var(--ds-surface-cream)]">
        <div className="flex flex-col-reverse items-start gap-8 px-6 pb-8 pt-8 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:pt-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--ds-blue)]">
              <Dot pulse />
              מחכים לאישור שלך
            </div>
            <h3 className="mt-3 text-[30px] font-black leading-[1.1] text-[var(--ds-ink)] sm:text-[36px]">
              יש לכם מייל<br />מאיתנו
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--ds-ink-subtle)]">
              שלחנו קישור אימות אל
              <span dir="ltr" className="ms-2 inline-block rounded-full bg-white px-3 py-0.5 text-[14px] font-bold text-[var(--ds-blue)] ring-1 ring-[var(--ds-border-soft)]">{email}</span>
            </p>
          </div>
          <Envelope />
        </div>

        <ol className="grid border-t border-[rgba(17,69,122,0.1)] bg-white sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3 border-b border-[rgba(17,69,122,0.08)] px-6 py-5 sm:border-b-0 sm:border-s sm:first:border-s-0 sm:px-6">
              <span className="text-[13px] font-black text-[var(--ds-yellow)]">0{i + 1}</span>
              <div>
                <div className="text-[15px] font-bold text-[var(--ds-blue)]">{title}</div>
                <div className="mt-0.5 text-[13px] leading-snug text-[var(--ds-ink-muted)]">{text}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-5 flex flex-col gap-2 px-2 text-[13px] leading-relaxed text-[var(--ds-ink-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>
          לא מוצאים? כדאי להציץ בתיקיית הספאם ולסמן אותנו כ"לא ספאם".
        </p>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="inline-flex shrink-0 items-center gap-1.5 self-start font-bold text-[var(--ds-blue)] underline underline-offset-4 disabled:opacity-60 sm:self-auto"
        >
          {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {resent === 'ok' ? 'נשלח שוב ✓' : 'לשלוח את המייל שוב'}
        </button>
      </div>
      {resent === 'fail' && <p className="mt-2 px-2 text-[13px] text-[var(--ds-danger)]">השליחה לא הצליחה. נסו שוב בעוד רגע.</p>}
    </div>
  );
}
