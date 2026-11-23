import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Crown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ds';

// Between step 3 and step 4 of a new business (her call, 23.11.2026): the basic page is ready,
// and the owner chooses to upgrade to a landing page (steps 4–7) or to finish now (plans).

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

export default function SetupCelebrate({ busy, error, onUpgrade, onFinish }) {
  useEffect(() => { burst(); }, []);

  return (
    <div className="overflow-hidden rounded-[var(--ds-r-xl)] bg-[var(--ds-surface-cream)]">
      <div className="mx-auto flex max-w-[640px] flex-col items-center px-6 py-12 text-center sm:py-16">
        <div className="text-[56px] font-black leading-none text-[var(--ds-blue)] sm:text-[72px]">הידד!</div>
        <h2 className="mt-4 text-[22px] font-black leading-snug text-[var(--ds-ink)] sm:text-[26px]">
          הדף העסקי שלך עלה לאתר ונשלח לאישור
        </h2>

        <div className="mt-8 w-full rounded-[var(--ds-r-lg)] bg-white p-6 text-start shadow-[0_8px_28px_rgba(17,69,122,0.08)] sm:p-7">
          <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--ds-blue)]">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ds-yellow)]"><Crown className="h-4 w-4" strokeWidth={2.5} /></span>
            ללא עלות נוספת
          </div>
          <p className="mt-3 text-[17px] font-bold leading-snug text-[var(--ds-ink)]">
            כעת יש לך אפשרות לשדרג את הדף העסקי לדף נחיתה, בו תוכל להשתמש לשיווק ולמידע על העסק שלך.
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--ds-ink-subtle)]">
            דף נחיתה מעלה את אחוזי ההמרה ב-80% וזוכה באתר לחשיפה גבוהה יותר.
          </p>
        </div>

        {error && <p className="mt-5 w-full rounded-[var(--ds-r-md)] bg-[#fdecec] px-4 py-3 text-[14px] text-[var(--ds-danger)]">{error}</p>}

        <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
          <Button size="lg" onClick={onUpgrade} disabled={busy} className="sm:px-8">
            <Crown className="h-5 w-5 text-[var(--ds-yellow)]" strokeWidth={2.5} />
            אני רוצה לשדרג לדף נחיתה
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button size="lg" variant="outline" onClick={onFinish} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            אני רוצה לסיים כעת
          </Button>
        </div>
      </div>
    </div>
  );
}
