import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { LayoutTemplate, Megaphone, Heart, Share2, Mail, Star, Globe, Search, Sparkles, ArrowLeft, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionHead, Highlight, LogoMark, Smile, Bag, Button } from '@/components/ds';

// About page in the מ'חדש language — copy from her doc "דף אודות" (21.11.2026).

const STEPS = [
  { icon: LayoutTemplate, title: 'מיני סייט מקצועי לעסק', text: 'מקבלים מיני-אתר מקצועי בדף אחד, עם תמונות, סרטונים, קטלוג, המלצות ודרכי התקשרות. כל מה שצריך כדי להציג את העסק ולבנות אמון.' },
  { icon: Megaphone, title: 'מפרסמים משהו ששווה לגלות', text: 'מעלים מוצר, שירות או מבצע מעניין, ונותנים ללקוחות סיבה להכיר אתכם.' },
  { icon: Heart, title: 'צוברים לייקים וזוכים בחשיפה', text: "מתקדמים בתחרויות לייקים שבועיות וחודשיות לפי תחומים ואזורים. פרסומים מצליחים יכולים לזכות בחשיפה אורגנית נוספת בתוך מ'חדש ומחוצה לה.", note: 'אפשר גם לשתף את הפרסום עם חברים ולקוחות כדי לצבור לייקים ראשונים.' },
];

const PLANS = [
  { name: 'מסלול חינמי', tag: 'מתחילים כאן', text: 'מצטרפים ומפרסמים ללא עלות וללא התחייבות. אין חובה לשלוח מיילים, אבל כל מייל פרסומי או בקשת המלצה שנשלחים דרך המערכת מקדמים את דירוג העסק.', featured: true },
  { name: 'מסלול פרמיום', text: 'בתשלום חודשי קבוע מקבלים מיקום מועדף בעמוד הבית וחשיפה גבוהה יותר, ללא צורך בפעולות נוספות.' },
  { name: 'פרסום בבאנר', text: 'אפשר לרכוש באנר בולט בעמוד הבית בתשלום חודשי, לחשיפה מרבית.' },
];

const TOOLS = [
  { icon: Mail, title: 'מעצב מיילים חדשני', text: 'ליצירת מיילים פרסומיים ובקשות המלצה מעוצבות.', to: '/EmailDesignerHome' },
  { icon: Star, title: 'מערכת המלצות', text: 'שבונה אמון אצל לקוחות חדשים.', to: '/AllReviews' },
  { icon: Globe, title: 'מיני סייט מקצועי', text: 'שאפשר לשתף עם לקוחות.' },
];

export default function AboutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "אודות מ'חדש · פלטפורמת פרסום וגילוי עסקים לציבור החרדי";
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
    m.content = "מ'חדש היא פלטפורמת פרסום וגילוי עסקים לציבור החרדי, שמאפשרת גם לעסקים קטנים לקבל חשיפה אורגנית ופניות מלקוחות חדשים. מתחילים בחינם.";
  }, []);

  const startJoin = async () => {
    const target = createPageUrl('Dashboard') + '?action=new';
    if (await base44.auth.isAuthenticated()) navigate(target);
    else base44.auth.redirectToLogin(window.location.origin + target);
  };
  const toHow = () => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div dir="rtl" className="ds-root bg-white">
      {/* Opening */}
      <section className="relative overflow-hidden bg-[var(--ds-surface-cream)]">
        <Bag className="pointer-events-none absolute -left-10 top-10 hidden h-[260px] w-auto opacity-[0.12] lg:block" />
        <div className="relative mx-auto flex max-w-[980px] flex-col items-center px-4 py-16 text-center lg:py-24">
          <LogoMark className="mb-6 h-20 w-auto" />
          <h1 className="text-[34px] font-black leading-[1.25] text-[var(--ds-blue)] sm:text-[46px] lg:text-[60px]">
            יש לכם משהו טוב?<br /><Highlight>חייבים לגלות אותו.</Highlight>
          </h1>
          <p className="mt-6 max-w-[720px] text-[18px] leading-relaxed text-[var(--ds-blue)] lg:text-[20px]">
            יש לכם מוצר חדש, שירות מיוחד או מבצע ששווה להכיר? במ'חדש תוכלו להגיע ללקוחות שמתעניינים במה שאתם מציעים, עוד לפני שהם מתחילים לחפש.
          </p>
          <p className="mt-4 max-w-[680px] text-[16px] leading-relaxed text-[var(--ds-ink-subtle)]">
            מ'חדש היא פלטפורמת פרסום וגילוי עסקים לציבור החרדי, שמאפשרת גם לעסקים קטנים לקבל חשיפה אורגנית ופניות מלקוחות חדשים.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button variant="yellow" size="lg" arrow className="px-8 text-[17px] font-black" onClick={startJoin}>מתחילים לפרסם בחינם</Button>
            <Button variant="outline" size="lg" className="px-8 text-[17px]" onClick={toHow}>איך זה עובד?</Button>
          </div>
        </div>
      </section>

      {/* Discovery vs. a regular index */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-[1100px] px-4">
          <SectionHead title="לא מחכים שיחפשו אתכם." highlight="גורמים להם לגלות אתכם." align="center" className="mb-10" />
          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-[24px] border border-[rgba(17,69,122,0.14)] bg-[var(--ds-surface-gray)] p-7">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-[var(--ds-ink-subtle)]"><Search className="h-5 w-5" /></span>
              <h3 className="text-[20px] font-black text-[var(--ds-ink-subtle)]">באינדקס רגיל</h3>
              <p className="text-[16px] leading-relaxed text-[var(--ds-ink-subtle)]">לקוחות מוצאים אתכם רק כשהם מחפשים.</p>
            </div>
            <div className="flex flex-col gap-3 rounded-[24px] border border-[rgba(251,196,3,0.6)] bg-[#fffbeb] p-7 shadow-[0_10px_30px_rgba(251,196,3,0.18)]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Sparkles className="h-5 w-5" /></span>
              <h3 className="text-[20px] font-black text-[var(--ds-blue)]">במ'חדש</h3>
              <p className="text-[16px] leading-relaxed text-[var(--ds-blue)]">הלקוחות יכולים לגלות את העסק שלכם לפי תחום, מיקום וקהילה, ולהכיר מוצרים, שירותים ומבצעים שלא ידעו שקיימים.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-[var(--ds-surface-cream)] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-4">
          <SectionHead title="איך זה" highlight="עובד?" align="center" className="mb-10" />
          <ol className="grid gap-5 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex flex-col gap-3 rounded-[24px] bg-white p-7 shadow-[0_6px_24px_rgba(17,69,122,0.08)]">
                <span className="absolute left-6 top-6 text-[44px] font-black leading-none text-[rgba(17,69,122,0.08)]" aria-hidden>{i + 1}</span>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--ds-blue)] text-[var(--ds-yellow)]"><s.icon className="h-6 w-6" /></span>
                <h3 className="text-[20px] font-black text-[var(--ds-blue)]">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-[var(--ds-ink-subtle)]">{s.text}</p>
                {s.note && <p className="mt-auto flex items-start gap-2 rounded-[14px] bg-[#fffbeb] p-3 text-[14px] text-[var(--ds-blue)]"><Share2 className="mt-0.5 h-4 w-4 shrink-0" />{s.note}</p>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Small business */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-[1100px] px-4">
          <div className="relative overflow-hidden rounded-[32px] bg-[var(--ds-yellow)] px-7 py-12 text-center lg:px-16 lg:py-16">
            <Smile className="pointer-events-none absolute -bottom-6 -left-6 h-40 w-auto opacity-25" />
            <h2 className="text-[30px] font-black leading-tight text-[var(--ds-blue)] lg:text-[44px]">גם עסק קטן יכול לבלוט בגדול</h2>
            <p className="mx-auto mt-5 max-w-[720px] text-[17px] leading-relaxed text-[var(--ds-blue)] lg:text-[19px]">
              במ'חדש לא חייבים להיות הכי מוכרים. כל חידוש מעניין יכול לצבור תאוצה בפני עצמו, להגיע לקהל המתאים ולהביא פניות איכותיות, בלי תקציב פרסום גדול.
            </p>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="bg-[var(--ds-surface-cream)] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-4">
          <SectionHead title="מתחילים בחינם." highlight="מתקדמים איך שרוצים." align="center" className="mb-10" />
          <div className="grid gap-5 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className={cn('flex flex-col gap-3 rounded-[24px] p-7', p.featured ? 'bg-[var(--ds-blue)] text-white shadow-[0_14px_40px_rgba(17,69,122,0.25)]' : 'bg-white shadow-[0_6px_24px_rgba(17,69,122,0.08)]')}>
                {p.tag && <span className="self-start rounded-full bg-[var(--ds-yellow)] px-3 py-1 text-[13px] font-black text-[var(--ds-blue)]">{p.tag}</span>}
                <h3 className={cn('text-[22px] font-black', p.featured ? 'text-white' : 'text-[var(--ds-blue)]')}>{p.name}</h3>
                <p className={cn('text-[15px] leading-relaxed', p.featured ? 'text-white/80' : 'text-[var(--ds-ink-subtle)]')}>{p.text}</p>
                {p.featured && <Button variant="yellow" arrow className="mt-auto self-start font-black" onClick={startJoin}>מתחילים בחינם</Button>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tools */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-[1100px] px-4">
          <SectionHead title="כלים שעוזרים לכם" highlight="לצמוח" align="center" className="mb-10" />
          <div className="grid gap-5 md:grid-cols-3">
            {TOOLS.map((t) => {
              const body = (
                <>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#fef3cd] text-[var(--ds-blue)]"><t.icon className="h-6 w-6" /></span>
                  <h3 className="text-[19px] font-black text-[var(--ds-blue)]">{t.title}</h3>
                  <p className="text-[15px] leading-relaxed text-[var(--ds-ink-subtle)]">{t.text}</p>
                  {t.to && <span className="mt-auto inline-flex items-center gap-1 text-[14px] font-bold text-[var(--ds-blue)]">לפרטים <ArrowLeft className="h-4 w-4" /></span>}
                </>
              );
              const cls = 'flex h-full flex-col items-start gap-3 rounded-[24px] border border-[rgba(17,69,122,0.12)] bg-white p-7 transition-shadow';
              return t.to
                ? <Link key={t.title} to={t.to} className={cn(cls, 'hover:shadow-[0_10px_30px_rgba(17,69,122,0.14)]')}>{body}</Link>
                : <div key={t.title} className={cls}>{body}</div>;
            })}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="pb-20">
        <div className="mx-auto max-w-[1100px] px-4">
          <div className="relative isolate overflow-hidden rounded-[32px] bg-[var(--ds-blue)] px-7 py-14 text-center text-white lg:py-20">
            <div aria-hidden className="absolute -left-16 -top-16 -z-10 h-56 w-56 rounded-full bg-white/[0.06]" />
            <div aria-hidden className="absolute -bottom-20 -right-10 -z-10 h-64 w-64 rounded-full bg-[#0b3560]" />
            <h2 className="text-[32px] font-black leading-tight text-white lg:text-[50px]">הגיע הזמן <Highlight className="text-[var(--ds-blue)]">שיגלו אתכם.</Highlight></h2>
            <p className="mx-auto mt-5 max-w-[620px] text-[17px] leading-relaxed text-white/80 lg:text-[19px]">
              במ'חדש אתם לא רק מפרסמים את העסק. אתם נותנים לאנשים סיבה לגלות אותו.
            </p>
            <button
              type="button"
              onClick={startJoin}
              className="ds-btn-clouds ds-btn-clouds--yellow mt-8 inline-flex h-[56px] items-center gap-3 rounded-[var(--ds-r-sm)] bg-[var(--ds-yellow)] px-8 text-[18px] font-black text-[var(--ds-blue)]"
            >
              מתחילים לפרסם בחינם <ArrowLeft aria-hidden className="h-5 w-5" />
            </button>
            <ul className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[14px] text-white/70">
              {['ללא עלות', 'ללא התחייבות'].map((x) => <li key={x} className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[var(--ds-yellow)]" />{x}</li>)}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
