import React, { useEffect, useMemo, useState } from 'react';
import { Phone, Mail, MapPin, Clock, Globe, Check, Download, Share2, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { Button, Badge, Chip, Card, ItemCard, Bubble, Price, SectionHead, Highlight, RatingPill, RatingSummary, ReviewCard } from '@/components/ds';
import { usePage } from './context';
import { trackEvent, whatsappHref, submitLead } from './useBusinessPage';

// ---------- building blocks ----------

export function Section({ id, tone, className, children }) {
  return (
    <section id={id} className={cn('py-14 lg:py-20', tone === 'cream' && 'bg-[var(--ds-surface-cream)]', tone === 'blue' && 'bg-[var(--ds-surface-blue)]', className)}>
      <div className="mx-auto w-full max-w-[1488px] px-4 lg:px-6">{children}</div>
    </section>
  );
}

function Img({ src, alt = '', className }) {
  return src ? <div className={cn('ds-zoom-frame overflow-hidden', className)}><img src={src} alt={alt} loading="lazy" className="ds-zoom-img h-full w-full object-cover" /></div> : <div className={cn('bg-[var(--ds-surface-blue)]', className)} aria-hidden />;
}

// Hero images rotate (crossfade) when the business has more than one; pauses on hover
export function Slides({ images, alt = '', className, interval = 5000, delay = 0, dots = true }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = images.length;
  useEffect(() => {
    if (n < 2 || paused) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let t;
    const start = setTimeout(() => { t = setInterval(() => setI((x) => (x + 1) % n), interval); }, delay);
    return () => { clearTimeout(start); clearInterval(t); };
  }, [n, paused, interval, delay]);
  if (!n) return <div className={cn('bg-[var(--ds-surface-blue)]', className)} aria-hidden />;
  return (
    <div className={cn('relative overflow-hidden', className)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {images.map((src, k) => (
        <img key={src} src={src} alt={k === i ? alt : ''} loading={k === 0 ? 'eager' : 'lazy'}
          className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-1000', k === i ? 'opacity-100' : 'opacity-0')} />
      ))}
      {dots && n > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((src, k) => (
            <button key={src} type="button" aria-label={`תמונה ${k + 1}`} onClick={() => setI(k)}
              className={cn('h-2 rounded-full bg-white/90 shadow transition-all', k === i ? 'w-5' : 'w-2 opacity-60')} />
          ))}
        </div>
      )}
    </div>
  );
}

function Logo({ src, size = 'md', className }) {
  if (!src) return null;
  const s = size === 'lg' ? 'h-[150px] w-[150px] lg:h-[218px] lg:w-[218px] border-[6px]' : size === 'sm' ? 'h-12 w-12 border-2' : 'h-[110px] w-[110px] border-4';
  return <img src={src} alt="" className={cn('shrink-0 rounded-full border-white bg-white object-cover shadow-[var(--ds-shadow-card)]', s, className)} />;
}

function OpenBubble({ className }) {
  const p = usePage();
  if (!p.openStatus) return null;
  return (
    <Bubble status={p.openStatus} className={className}>
      {p.openStatus === 'open' ? 'פתוח עכשיו' : 'סגור עכשיו'}
      {p.hours[0] && !p.hours[0].closed && <span className="text-[var(--ds-ink-muted)]">· {p.hours[0].label} {p.hours[0].text}</span>}
    </Bubble>
  );
}

function Rating({ className }) {
  const p = usePage();
  // design checks only: ?preview_rating=4.9:128 shows sample numbers for a business without recommendations
  const sample = new URLSearchParams(window.location.search).get('preview_rating')?.split(':');
  if (!p.ratings.length && sample?.length === 2) return <RatingPill average={Number(sample[0])} count={Number(sample[1])} className={className} />;
  return <RatingPill average={p.avg} count={p.ratings.length} className={className} />;
}

function CheckItem({ children, light }) {
  return (
    <li className="flex items-start gap-2">
      <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', light ? 'bg-white/20 text-white' : 'bg-[var(--ds-green)] text-white')}>
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      <span>{children}</span>
    </li>
  );
}

function WhatsAppButton({ size = 'md', className, children = 'וואטסאפ' }) {
  const p = usePage();
  if (!p.whatsapp) return null;
  return (
    <Button as="a" size={size} variant="whatsapp" className={className} href={whatsappHref(p.whatsapp.number)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(p.id, 'whatsapp_click')}>
      <MessageCircle className="h-4 w-4" />{children}
    </Button>
  );
}

function CallButton({ variant = 'primary', size = 'md', className, label }) {
  const p = usePage();
  const phone = p.phones[0];
  if (!phone) return null;
  return (
    <Button as="a" variant={variant} size={size} className={className} href={`tel:${phone.number}`} onClick={() => trackEvent(p.id, 'phone_call')}>
      <Phone className="h-4 w-4" />{label || <>חיוג · <span dir="ltr">{phone.number}</span></>}
    </Button>
  );
}

function LeadButton({ variant = 'primary', size = 'md', className, subject, children = 'השאירו פרטים' }) {
  const p = usePage();
  if (!p.acceptsContact) return null;
  return <Button variant={variant} size={size} className={className} arrow onClick={() => p.goToContact(subject)}>{children}</Button>;
}

function ShareButton({ className }) {
  const p = usePage();
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: p.name, text: `מצאתי עסק מעולה בפרסום המונים: ${p.name}`, url: window.location.href });
      else await navigator.clipboard.writeText(window.location.href);
    } catch (_) {}
  };
  return <Button variant="outline" className={className} onClick={share}><Share2 className="h-4 w-4" />שיתוף בקהילה</Button>;
}

function Chips({ className }) {
  const p = usePage();
  const chips = [p.category, p.city, p.serviceArea && `אזור שירות: ${p.serviceArea}`, p.years && `ותק ${p.years} שנה`].filter(Boolean);
  if (!chips.length) return null;
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {chips.map((c) => <span key={c} className="rounded-full border border-[var(--ds-border-soft)] bg-white px-3 py-1 text-[13px]">{c}</span>)}
    </div>
  );
}

// ---------- heroes ----------

// Service A (358:91): text on the right, tall image on the left
export function HeroSplit() {
  const p = usePage();
  return (
    <section className="bg-[var(--ds-surface-cream)] py-10 lg:py-14">
      <div className="mx-auto grid max-w-[1488px] items-center gap-10 px-4 lg:grid-cols-[1fr_auto] lg:px-6">
        <div className="flex max-w-[560px] flex-col items-start gap-5">
          <Logo src={p.logo} />
          <h1 className="ds-display">{p.name}</h1>
          {p.description && <p className="ds-body-lg text-[var(--ds-ink-muted)]">{p.description}</p>}
          <Chips />
          <div className="flex flex-wrap gap-3">
            <LeadButton />
            <WhatsAppButton />
            {p.pdfs.length > 0 && <Button variant="outline" onClick={() => p.scrollTo('catalog')}>לקטלוג</Button>}
          </div>
        </div>
        {p.images[0] && (
          <div className="relative mx-auto w-full max-w-[690px] lg:w-[690px]">
            <Slides images={p.images} alt={p.name} className="aspect-[690/560] w-full rounded-[var(--ds-r-xl)]" />
            <OpenBubble className="absolute right-4 top-4" />
            <Rating className="absolute bottom-5 left-5" />
          </div>
        )}
      </div>
    </section>
  );
}

// Service B (472:335): wide image, logo overlapping, centered title
export function HeroBanner() {
  const p = usePage();
  return (
    <section className="bg-[var(--ds-surface-cream)] pb-12 pt-6">
      <div className="mx-auto max-w-[1632px] px-4 lg:px-6">
        {p.images[0] && (
          <div className="relative">
            <Slides images={p.images} alt={p.name} className="h-[260px] w-full rounded-[var(--ds-r-xl)] sm:h-[360px] lg:h-[470px]" />
            <div className="absolute right-4 top-4 flex flex-col items-start gap-2">
              <OpenBubble />
              <Rating />
            </div>
          </div>
        )}
        <div className={cn('flex flex-col items-center gap-4 text-center', p.images[0] && p.logo ? '-mt-[75px] lg:-mt-[109px]' : 'mt-8')}>
          <Logo src={p.logo} size="lg" className="relative" />
          <h1 className="ds-display mt-2">{p.name}</h1>
          {p.description && <p className="ds-body-lg max-w-[640px] text-[var(--ds-ink-muted)]">{p.description}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            <LeadButton />
            <WhatsAppButton />
          </div>
        </div>
      </div>
    </section>
  );
}

// Products A (409:492): full-bleed dark photo, centered copy
export function HeroDark() {
  const p = usePage();
  return (
    <section className="relative flex min-h-[420px] items-center justify-center overflow-hidden bg-[var(--ds-blue)] lg:min-h-[560px]">
      {p.images[0] && <Slides images={p.images} alt={p.name} dots={false} className="!absolute inset-0 h-full w-full" />}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,20,35,.75),rgba(10,20,35,.45))]" aria-hidden />
      <div className="relative flex flex-col items-center gap-4 px-4 py-16 text-center text-white">
        <Logo src={p.logo} />
        <OpenBubble />
        <h1 className="ds-display text-white">{p.name}</h1>
        {p.description && <p className="ds-body-lg max-w-[620px] text-white/85">{p.description}</p>}
        <div className="flex flex-wrap justify-center gap-3">
          {p.products.length > 0
            ? <Button variant="yellow" size="lg" arrow onClick={() => p.scrollTo('products')}>לרכישה</Button>
            : <LeadButton variant="yellow" size="lg" />}
          <WhatsAppButton size="lg" />
        </div>
      </div>
      <Rating className="absolute bottom-5 left-5" />
    </section>
  );
}

// Products B (472:825): copy on the right, 2×2 image grid on the left
export function HeroGrid() {
  const p = usePage();
  // up to 4 cells; with more than 4 images each cell rotates through its share, staggered
  const grid = p.images.slice(0, 4).map((_, c) => p.images.filter((__, j) => j % 4 === c));
  return (
    <section className="bg-[var(--ds-surface-cream)] py-10 lg:py-14">
      <div className={cn('mx-auto grid max-w-[1488px] items-center gap-10 px-4 lg:px-6', grid.length && 'lg:grid-cols-[minmax(0,560px)_minmax(0,780px)] lg:justify-between')}>
        <div className="flex flex-col items-start gap-5">
          <div className="flex items-center gap-4">
            <Logo src={p.logo} />
            {p.category && <span className="rounded-full bg-white px-4 py-1.5 ds-sm font-bold shadow-[var(--ds-shadow-card)]">{p.category}</span>}
          </div>
          <h1 className="ds-display lg:text-[64px]">{p.name}</h1>
          {p.description && <p className="ds-body-lg text-[var(--ds-ink-muted)]">{p.description}</p>}
          <OpenBubble />
          <div className="flex flex-wrap gap-3">
            {p.products.length > 0 ? <Button size="lg" arrow onClick={() => p.scrollTo('products')}>לרכישה</Button> : <LeadButton size="lg" />}
            <WhatsAppButton size="lg" />
          </div>
        </div>
        {grid.length > 0 && (
          <div className={cn('grid gap-4', grid.length > 1 && 'grid-cols-2')}>
            {grid.map((imgs, i) => <Slides key={imgs[0]} images={imgs} dots={false} delay={i * 1200} className={cn('w-full rounded-[var(--ds-r-lg)]', grid.length === 3 && i === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square')} />)}
          </div>
        )}
      </div>
    </section>
  );
}

// ---------- strips / gallery ----------

// Scrolling "חדש" strip built from the business tags (decision 12 — to confirm with Chani)
export function TagTicker({ variant = 'strip' }) {
  const p = usePage();
  if (p.tags.length < 3) return null; // with 1–2 tags the strip just repeats the same word
  const row = [...p.tags, ...p.tags];
  return (
    <div className={cn('overflow-hidden py-3', variant === 'strip' ? 'bg-[var(--ds-yellow)]' : 'bg-white py-6')} dir="rtl">
      <div className="ds-marquee flex w-max gap-8 whitespace-nowrap">
        {[row, row].map((r, k) => (
          <div key={k} className="flex gap-8" aria-hidden={k === 1}>
            {r.map((t, i) => (
              variant === 'strip'
                ? <span key={i} className="flex items-center gap-8 text-[16px]"><b className="font-black">חדש</b><span>{t}</span><span aria-hidden>✦</span></span>
                : <span key={i} className="rounded-full bg-[rgba(251,196,3,0.4)] px-4 py-1.5 text-[15px]"><b>חדש</b> · {t}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- content sections ----------

function dealBadge(deal) {
  if (!deal?.ends_at) return null;
  const d = new Date(deal.ends_at);
  return `תקף עד ${d.getDate()}.${d.getMonth() + 1}`;
}

// "מה חדש אצלנו" — the business's current deal / new service
export function DealSection({ titled = true, tone }) {
  const p = usePage();
  const d = p.deal;
  if (!d) return null;
  const points = [d.included, d.suits, d.terms].filter(Boolean);
  return (
    <Section id="deal" tone={tone}>
      {titled && <SectionHead title="מה" highlight="חדש" className="mb-10" subtitle="הסיבה לחזור לדף — מתחלף לפי מה שהעסק מחדש" />}
      <Card className="grid items-center gap-8 overflow-visible p-5 lg:grid-cols-[1fr_420px] lg:p-8">
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="yellow">{d.kind === 'new' ? 'חדש' : 'מבצע חדש'}</Badge>
            {dealBadge(d) && <Badge tone="soft">{dealBadge(d)}</Badge>}
          </div>
          <h3 className="ds-h2">{d.title}</h3>
          {d.description && <p className="ds-body text-[var(--ds-ink-muted)]">{d.description}</p>}
          {points.length > 0 && <ul className="flex flex-col gap-2 ds-body sm:flex-row sm:flex-wrap sm:gap-6">{points.map((t) => <CheckItem key={t}>{t}</CheckItem>)}</ul>}
          <div className="flex flex-wrap gap-3 pt-2">
            <LeadButton subject={d.title}>רוצה לשמוע פרטים</LeadButton>
            <ShareButton />
          </div>
        </div>
        {d.image_url && (
          <div className="relative">
            <Img src={d.image_url} alt={d.title} className="aspect-[420/300] w-full rounded-[var(--ds-r-lg)]" />
            <span className="ds-starburst absolute -bottom-6 -left-4 flex h-[92px] w-[92px] items-center justify-center text-[22px] font-black text-[var(--ds-blue)]">{d.kind === 'new' ? 'חדש' : 'מבצע'}</span>
          </div>
        )}
      </Card>
    </Section>
  );
}

// "זה בשבילכם אם…" (up to 5)
export function AudienceSection({ variant = 'cream' }) {
  const p = usePage();
  if (!p.audience.length) return null;
  return (
    <Section id="audience" tone="cream">
      <SectionHead title={<>זה <Highlight>בשבילכם</Highlight> אם…</>} className="mb-10" />
      <div className="flex flex-wrap justify-center gap-5">
        {p.audience.map((a) => (
          <Card key={a.title} tone={variant === 'soft' ? 'soft' : 'white'} className={cn('flex w-full flex-col gap-3 p-6 sm:w-[calc(50%-10px)]', p.audience.length !== 4 ? 'lg:w-[calc(33.333%-14px)]' : 'lg:w-[calc(50%-10px)]', variant !== 'soft' && 'border-t-[6px] border-t-[var(--ds-yellow)] shadow-none')}>
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white">
              <Check className="h-4 w-4" strokeWidth={3} />
              <span className="absolute -left-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[var(--ds-green)]" aria-hidden />
            </span>
            <h3 className="ds-h4">{a.title}</h3>
            {a.text && <p className="ds-body text-[var(--ds-ink-neutral)]">{a.text}</p>}
          </Card>
        ))}
      </div>
    </Section>
  );
}

// "מה אנחנו עושים — ובמה אנחנו שונים": details + steps (blue card) and differentiators (list)
export function WhatWeDoSection() {
  const p = usePage();
  const html = useMemo(() => (p.detailsHtml ? sanitizeHtml(p.detailsHtml) : null), [p.detailsHtml]);
  const hasMain = p.detailsHtml || p.steps.length;
  if (!hasMain && !p.advantages.length) return null;
  return (
    <Section id="about">
      <SectionHead title={p.advantages.length ? 'מה אנחנו עושים — ובמה אנחנו' : 'מה אנחנו'} highlight={p.advantages.length ? 'שונים' : 'עושים'} className="mb-10" />
      <div className={cn('grid gap-6', hasMain && p.advantages.length && 'lg:grid-cols-[1fr_1.25fr]')}>
        {hasMain && (
          <Card tone="blue" className="flex flex-col gap-6 p-7 lg:p-9">
            <h3 className="ds-h3 text-white">מה אנחנו עושים</h3>
            {html && <div className="ds-body text-white/85 [&_a]:underline [&_p]:mb-2" dangerouslySetInnerHTML={{ __html: html }} />}
            {p.steps.length > 0 && (
              <ol className="relative flex flex-col gap-5 before:absolute before:bottom-4 before:right-[15px] before:top-4 before:w-px before:bg-white/25">
                {p.steps.map((s, i) => (
                  <li key={s.title} className="relative flex items-start gap-4">
                    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-black', i === p.steps.length - 1 ? 'bg-[var(--ds-green)] text-white' : 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]')}>{i + 1}</span>
                    <div>
                      <p className="font-bold text-white">{s.title}</p>
                      {s.text && <p className="ds-xs text-white/70">{s.text}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        )}
        {p.advantages.length > 0 && (
          <div className="flex flex-col gap-4">
            {p.advantages.map((a, i) => (
              <Card key={a.title} className="flex items-start gap-5 p-6 shadow-none">
                <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--ds-r-md)] text-[22px] font-black', i === 0 ? 'bg-[var(--ds-yellow)]' : 'bg-[var(--ds-yellow-tint)]')}>{i + 1}</span>
                <div>
                  <h3 className="ds-h4">{a.title}</h3>
                  {a.text && <p className="ds-body mt-1 text-[var(--ds-ink-neutral)]">{a.text}</p>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}

// "היתרונות שלנו" for the product templates: numbered columns (B) or cards (A)
export function AdvantagesSection({ variant = 'numbers' }) {
  const p = usePage();
  if (!p.advantages.length) return null;
  return (
    <Section id="advantages" tone="cream">
      <SectionHead title="היתרונות" highlight="שלנו" className="mb-10" />
      <div className={cn('grid gap-6', p.advantages.length > 1 && 'sm:grid-cols-2', p.advantages.length > 2 && 'lg:grid-cols-3')}>
        {p.advantages.map((a, i) => (
          variant === 'numbers' ? (
            <div key={a.title} className="flex flex-col gap-3 border-[var(--ds-border-soft)] lg:border-s lg:ps-8 lg:first:border-s-0 lg:first:ps-0">
              <span className="text-[64px] font-black leading-none text-[var(--ds-yellow)]">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="ds-h4">{a.title}</h3>
              {a.text && <p className="ds-body text-[var(--ds-ink-neutral)]">{a.text}</p>}
            </div>
          ) : (
            <Card key={a.title} tone={i === 0 ? 'blue' : 'soft'} className="flex flex-col gap-2 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--ds-r-sm)] bg-[var(--ds-yellow)] font-black text-[var(--ds-blue)]">{i + 1}</span>
              <h3 className={cn('ds-h4', i === 0 && 'text-white')}>{a.title}</h3>
              {a.text && <p className={cn('ds-body', i === 0 ? 'text-white/80' : 'text-[var(--ds-ink-neutral)]')}>{a.text}</p>}
            </Card>
          )
        ))}
      </div>
    </Section>
  );
}

function useCountdown(end) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, new Date(end).getTime() - now);
  return { days: Math.floor(ms / 864e5), hours: Math.floor(ms / 36e5) % 24, minutes: Math.floor(ms / 6e4) % 60 };
}

// "הסיבה לפנות עכשיו" — countdown to the deal's end (decision 10)
export function UrgencyBanner() {
  const p = usePage();
  const d = p.deal;
  const left = useCountdown(d?.ends_at || Date.now());
  if (!d?.ends_at) return null;
  const points = [d.included, d.suits, d.terms].filter(Boolean);
  const box = (n, label) => (
    <div className="flex w-[84px] flex-col items-center rounded-[var(--ds-r-md)] bg-white py-3 shadow-[var(--ds-shadow-card)]">
      <b className="text-[36px] leading-none">{String(n).padStart(2, '0')}</b>
      <span className="ds-xs text-[var(--ds-ink-muted)]">{label}</span>
    </div>
  );
  return (
    <Section id="now">
      <div className="grid items-center gap-10 rounded-[var(--ds-r-xl)] bg-[linear-gradient(90deg,#ffd84a,var(--ds-yellow))] p-7 lg:grid-cols-[1fr_auto] lg:p-12">
        <div className="flex flex-col items-start gap-4">
          <Badge tone="blue">למה דווקא עכשיו</Badge>
          <h2 className="ds-h1">{d.title}</h2>
          {d.description && <p className="ds-body-lg">{d.description}</p>}
          {points.length > 0 && <ul className="flex flex-col gap-2 ds-sm font-semibold sm:flex-row sm:gap-6">{points.map((t) => <CheckItem key={t}>{t}</CheckItem>)}</ul>}
          <div className="flex flex-wrap gap-3">
            <LeadButton subject={d.title}>לתפוס את ההצעה</LeadButton>
            {p.acceptsContact && <Button variant="outline" onClick={() => p.goToContact('שאלה על ההצעה')}>יש לי שאלה</Button>}
          </div>
          {d.scarcity_note && <p className="ds-xs">{d.scarcity_note}</p>}
        </div>
        <div className="mx-auto w-[300px] rotate-[-4deg] rounded-[var(--ds-r-lg)] bg-[var(--ds-blue)] p-5 shadow-[var(--ds-shadow-float)]">
          <p className="ds-xs mb-3 text-white/80">ההצעה מסתיימת בעוד</p>
          <div className="flex justify-between gap-2" dir="rtl">{box(left.days, 'ימים')}{box(left.hours, 'שעות')}{box(left.minutes, 'דקות')}</div>
        </div>
      </div>
    </Section>
  );
}

// Catalog / guide download (first PDF in the banner, the rest as links — decision 18)
export function CatalogBanner() {
  const p = usePage();
  const [form, setForm] = useState({ name: '', email: '' });
  const [sent, setSent] = useState(false);
  if (!p.pdfs.length) return null;
  const main = p.pdfs[0];
  const open = () => window.open(main.url, '_blank', 'noopener');
  const onSubmit = async (e) => {
    e.preventDefault();
    if (p.acceptsContact && form.name && form.email) {
      try {
        await submitLead(p, { name: form.name, email: form.email, subject: `בקשת ${main.name || 'קטלוג'}` });
      } catch (_) {}
    }
    setSent(true);
    open();
  };
  return (
    <Section id="catalog" tone="cream">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_440px]">
        <div className="flex flex-col items-start gap-4">
          <h2 className="ds-h1">הורידו את {main.name || 'הקטלוג המלא'}</h2>
          {main.highlights.length > 0 && <ul className="flex flex-col gap-2 ds-body sm:flex-row sm:flex-wrap sm:gap-6">{main.highlights.map((t) => <CheckItem key={t}>{t}</CheckItem>)}</ul>}
          <form onSubmit={onSubmit} className="flex w-full max-w-[600px] flex-col gap-2 rounded-[var(--ds-r-lg)] bg-white p-2 shadow-[var(--ds-shadow-card)] sm:flex-row">
            {p.acceptsContact && (
              <>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="שם מלא" className="h-11 min-w-0 flex-1 rounded-[var(--ds-r-sm)] px-3 outline-none" />
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="אימייל" className="h-11 min-w-0 flex-1 rounded-[var(--ds-r-sm)] border-[var(--ds-border-soft)] px-3 outline-none sm:border-s" />
              </>
            )}
            <Button type="submit" pill={false} arrow><Download className="h-4 w-4" />{p.acceptsContact ? 'שלחו לי את הקטלוג' : 'להורדה'}</Button>
          </form>
          {sent && <p className="ds-sm text-[var(--ds-green-text)]">הקובץ נפתח בחלון חדש ✓</p>}
          <p className="ds-xs text-[var(--ds-ink-muted)]">· קובץ PDF{main.pages ? ` · ${main.pages} עמודים` : ''}</p>
          {p.pdfs.length > 1 && (
            <ul className="flex flex-wrap gap-3 pt-2">
              {p.pdfs.slice(1).map((f) => (
                <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="ds-sm inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline"><Download className="h-3.5 w-3.5" />{f.name || 'קובץ נוסף'}</a></li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" onClick={open} className="relative mx-auto h-[360px] w-[300px]" aria-label={`פתיחת ${main.name || 'הקטלוג'}`}>
          <span className="absolute inset-0 translate-x-8 rotate-[8deg] rounded-[var(--ds-r-lg)] bg-[var(--ds-surface-blue)] shadow-[var(--ds-shadow-card)]" aria-hidden />
          <span className="absolute inset-0 translate-x-4 rotate-[4deg] rounded-[var(--ds-r-lg)] bg-white shadow-[var(--ds-shadow-card)]" aria-hidden />
          <span className="absolute inset-0 flex flex-col justify-end overflow-hidden rounded-[var(--ds-r-lg)] bg-[var(--ds-blue)] p-6 text-start text-white shadow-[var(--ds-shadow-float)]">
            {main.cover && <img src={main.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            {main.cover && <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[var(--ds-blue)] to-transparent" aria-hidden />}
            {!main.cover && p.logo && <img src={p.logo} alt="" className="absolute left-1/2 top-12 h-24 w-24 -translate-x-1/2 rounded-full border-4 border-white object-cover" />}
            <span className="relative mb-2 h-1 w-10 rounded-full bg-[var(--ds-yellow)]" />
            <b className="relative text-[24px] font-black leading-tight">{main.name || 'הקטלוג המלא'}</b>
            <span className="relative ds-xs text-white/70">{p.name}</span>
          </span>
          <span className="absolute -bottom-4 left-8 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[var(--ds-green)] text-white shadow-[var(--ds-shadow-raised)]"><Download className="h-6 w-6" /></span>
        </button>
      </div>
    </Section>
  );
}

// "מה אומרים עלינו"
export function ReviewsSection() {
  const p = usePage();
  const [all, setAll] = useState(false);
  if (!p.reviews.length) {
    // no reviews yet: only an invite to write the first one
    return (
      <Section id="reviews" tone="blue">
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="ds-h2">היו הראשונים להמליץ על {p.name}</h2>
          <Button onClick={p.writeReview}>כתבו המלצה</Button>
        </div>
      </Section>
    );
  }
  const shown = all ? p.reviews : p.reviews.slice(0, 3);
  return (
    <Section id="reviews" tone="blue">
      <SectionHead title="מה אומרים" highlight="עלינו" className="mb-10" />
      <div className="grid gap-5 lg:grid-cols-[repeat(3,1fr)_300px]">
        {shown.map((r) => <ReviewCard key={r.id} {...r} />)}
        <RatingSummary ratings={p.ratings} onWrite={p.writeReview} className="lg:col-start-4 lg:row-start-1" />
      </div>
      {p.reviews.length > 3 && !all && (
        <div className="mt-6 text-center"><Button variant="outline" onClick={() => setAll(true)}>לכל ההמלצות ({p.reviews.length})</Button></div>
      )}
    </Section>
  );
}

// ---------- products ----------

const KIND_LABEL = { product: 'מוצרים', service: 'שירותים', package: 'חבילות' };

function useProductTabs(products) {
  const kinds = [...new Set(products.map((x) => x.kind || 'product'))];
  const [tab, setTab] = useState('all');
  const list = tab === 'all' ? products : tab === 'featured' ? products.filter((x) => x.is_featured || x.badge) : products.filter((x) => (x.kind || 'product') === tab);
  const tabs = kinds.length > 1 ? [['all', 'הכול'], ...kinds.map((k) => [k, KIND_LABEL[k]])] : [];
  return { tab, setTab, list, tabs };
}

function ProductTabs({ tabs, tab, setTab }) {
  if (!tabs.length) return null;
  return <div className="mb-8 flex flex-wrap items-center gap-2">{tabs.map(([k, l]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{l}</Chip>)}</div>;
}

// Products A: 4-column grid of regular cards; optional sticky contact column (StickyContact)
export function ProductsGrid({ aside }) {
  const p = usePage();
  const t = useProductTabs(p.products);
  if (!p.products.length) return null;
  const want = (x) => (p.acceptsContact ? () => p.goToContact(`מעוניין/ת ב: ${x.name}`) : undefined);
  return (
    <Section id="products">
      <div className={cn('grid gap-8', aside && 'lg:grid-cols-[1fr_260px]')}>
        <div>
          <SectionHead title="מה אפשר" highlight="להזמין מאיתנו" className="mb-6" subtitle="כל פריט הוא נקודת פנייה — לחיצה פותחת טופס עם הפריט כבר מסומן" />
          <ProductTabs {...t} />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {t.list.map((x) => (
              <ItemCard key={x.id} image={x.image_url} title={x.name} description={x.description} tags={x.tags || []} badge={x.badge} price={x.price} was={x.compare_at_price} onCta={want(x)}
                className={cn(x.is_featured && 'border-2 border-[var(--ds-blue)]')} />
            ))}
          </div>
        </div>
        {aside}
      </div>
    </Section>
  );
}

// Products B: featured item as a big blue card + compact list
export function ProductsFeatured() {
  const p = usePage();
  const t = useProductTabs(p.products);
  if (!p.products.length) return null;
  const featured = t.list.find((x) => x.is_featured);
  const rest = t.list.filter((x) => x !== featured);
  const want = (x) => (p.acceptsContact ? () => p.goToContact(`מעוניין/ת ב: ${x.name}`) : undefined);
  return (
    <Section id="products">
      <SectionHead title="מה אפשר" highlight="להזמין מאיתנו" className="mb-6" subtitle="כל פריט הוא נקודת פנייה — לחיצה פותחת טופס עם הפריט כבר מסומן" />
      <ProductTabs {...t} />
      <div className={cn('grid gap-5', featured && 'lg:grid-cols-[1fr_380px]')}>
        {rest.length > 0 && (
          <div className="grid content-start gap-4 md:grid-cols-2">
            {rest.map((x) => <ItemCard key={x.id} variant="compact" image={x.image_url} title={x.name} description={x.description} badge={x.badge} price={x.price} was={x.compare_at_price} onCta={want(x)} />)}
          </div>
        )}
        {featured && (
          <Card tone="blue" className="flex flex-col overflow-hidden lg:row-start-1 lg:col-start-2">
            <div className="relative">
              <Img src={featured.image_url} alt={featured.name} className="aspect-[380/200] w-full" />
              {featured.badge && <Badge className="absolute right-4 top-4">{featured.badge}</Badge>}
            </div>
            <div className="flex flex-1 flex-col gap-3 p-6">
              <h3 className="ds-h3 text-white">{featured.name}</h3>
              {featured.description && <p className="ds-body text-white/80">{featured.description}</p>}
              <div className="mt-auto [&_*]:!text-white"><Price price={featured.price} was={featured.compare_at_price} className="[&>span:first-child]:text-[40px]" /></div>
              {want(featured) && <Button variant="yellow" className="w-full" arrow onClick={want(featured)}>רוצה את זה</Button>}
            </div>
          </Card>
        )}
      </div>
    </Section>
  );
}

// Products A side column (409:492 "עמודה דביקה · פרטי קשר")
export function StickyContact() {
  const p = usePage();
  return (
    <aside className="hidden lg:block">
      <Card className="sticky top-[150px] flex flex-col gap-3 p-5">
        <div className="flex items-center gap-3">
          <Logo src={p.logo} size="sm" />
          <div>
            <b className="block">{p.name}</b>
            {p.ratings.length > 0 && <span className="ds-xs text-[var(--ds-ink-muted)]">★ {p.avg.toFixed(1)} · {p.ratings.length} המלצות</span>}
          </div>
        </div>
        {p.openStatus && <Bubble status={p.openStatus} className="self-start bg-[var(--ds-green-tint)] shadow-none">{p.openStatus === 'open' ? 'פתוח עכשיו' : 'סגור עכשיו'}{p.todayHours && ` · עד ${p.todayHours.split('–').pop().trim()}`}</Bubble>}
        <CallButton className="w-full" />
        <WhatsAppButton className="w-full" />
        <LeadButton variant="yellow" className="w-full" />
        {p.hours.length > 0 && (
          <div className="border-t border-[var(--ds-border-soft)] pt-3">
            <p className="ds-xs text-[var(--ds-ink-muted)]">שעות פעילות</p>
            {p.hours.filter((h) => !h.closed).map((h) => <p key={h.label} className="ds-sm">{h.label} {h.text}</p>)}
          </div>
        )}
        {p.addresses[0] && (
          <div>
            <p className="ds-xs text-[var(--ds-ink-muted)]">כתובת</p>
            <p className="ds-sm">{p.addresses[0]}</p>
          </div>
        )}
      </Card>
    </aside>
  );
}

// ---------- contact ----------

function InfoItem({ icon: Icon, label, children, light }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-3">
      {Icon && <Icon className={cn('mt-1 h-4 w-4 shrink-0', light ? 'text-[var(--ds-yellow)]' : 'text-[var(--ds-ink-subtle)]')} />}
      <div className="min-w-0">
        <p className={cn('ds-xs', light ? 'text-white/60' : 'text-[var(--ds-ink-muted)]')}>{label}</p>
        <div className={cn('text-[16px] font-semibold', light && 'text-white')}>{children}</div>
      </div>
    </div>
  );
}

// All contact details, each row only if filled (phones: all listed — decision 17; extra addresses — decision 16)
function ContactInfo({ light, columns }) {
  // columns: 2 | 3 — layout of the details grid
  const p = usePage();
  const tel = (n) => <a href={`tel:${n}`} dir="ltr" onClick={() => trackEvent(p.id, 'phone_call')} className="hover:underline">{n}</a>;
  return (
    <div className={cn('grid gap-5 [overflow-wrap:anywhere]', columns && 'sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3')}>
      {p.phones.length > 0 && <InfoItem icon={Phone} light={light} label={p.phones.length > 1 ? 'טלפונים' : 'טלפון'}><div className="flex flex-col">{p.phones.map((x) => <span key={x.number}>{tel(x.number)}</span>)}</div></InfoItem>}
      {p.whatsapp && <InfoItem icon={MessageCircle} light={light} label="וואטסאפ"><a href={whatsappHref(p.whatsapp.number)} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:underline" onClick={() => trackEvent(p.id, 'whatsapp_click')}>{p.whatsapp.number}</a></InfoItem>}
      {p.email && <InfoItem icon={Mail} light={light} label="אימייל"><a href={`mailto:${p.email}`} className="break-all hover:underline">{p.email}</a></InfoItem>}
      {p.addresses.length > 0 && (
        <InfoItem icon={MapPin} light={light} label="כתובת">
          <span>{p.addresses[0]}</span>
          {p.addresses.length > 1 && (
            <details className="ds-sm mt-1 font-normal">
              <summary className="cursor-pointer opacity-80">סניפים נוספים ({p.addresses.length - 1})</summary>
              {p.addresses.slice(1).map((a) => <p key={a}>{a}</p>)}
            </details>
          )}
        </InfoItem>
      )}
      {p.serviceArea && <InfoItem icon={Globe} light={light} label="אזור שירות">{p.serviceArea}</InfoItem>}
      {p.hours.length > 0 && (
        <InfoItem icon={Clock} light={light} label="שעות פעילות">
          <div className="flex flex-col">{p.hours.map((h) => <span key={h.label} className={cn(h.closed && 'opacity-60')}>{h.label} {h.text}</span>)}</div>
        </InfoItem>
      )}
      {p.website && <InfoItem icon={Globe} light={light} label="אתר"><a href={p.website} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(p.id, 'website_click')} className="break-all hover:underline" dir="ltr">{p.website.replace(/^https?:\/\//, '')}</a></InfoItem>}
    </div>
  );
}

function Field({ label, children }) {
  return <label className="flex flex-col gap-1.5"><span className="ds-xs font-semibold">{label}</span>{children}</label>;
}

const SUBJECTS = ['שאלה כללית', 'הצעת מחיר', 'תיאום פגישה', 'אחר'];

export function LeadForm({ dark, compact }) {
  const p = usePage();
  const [f, setF] = useState({ name: '', phone: '', email: '', subject: '', message: '', consent: false });
  const [state, setState] = useState('idle');
  useEffect(() => { if (p.presetSubject) setF((x) => ({ ...x, subject: p.presetSubject })); }, [p.presetSubject]);
  if (!p.acceptsContact) return null;
  const input = cn('h-11 w-full rounded-[var(--ds-r-sm)] px-3 text-[15px] outline-none', dark ? 'border-b border-white/30 bg-transparent text-white placeholder:text-white/50 focus:border-white' : 'bg-[var(--ds-surface-blue)] text-[var(--ds-ink)] placeholder:text-[var(--ds-ink-subtle)] focus:ring-2 focus:ring-[var(--ds-blue)]/30');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setState('sending');
    try {
      await submitLead(p, f);
      setState('sent');
    } catch (_) {
      setState('error');
    }
  };
  if (state === 'sent') return <div className={cn('rounded-[var(--ds-r-lg)] p-8 text-center', dark ? 'text-white' : '')}><p className="ds-h3">הפנייה נשלחה ✓</p><p className="ds-body mt-2 opacity-80">{p.name} יחזרו אליכם בהקדם.</p></div>;
  const subjects = p.presetSubject && !SUBJECTS.includes(p.presetSubject) ? [p.presetSubject, ...SUBJECTS] : SUBJECTS;
  return (
    <form onSubmit={submit} className={cn('flex flex-col gap-4', dark && 'text-white')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="שם מלא"><input required className={input} value={f.name} onChange={set('name')} placeholder="שם מלא" /></Field>
        <Field label="טלפון"><input className={input} value={f.phone} onChange={set('phone')} placeholder="050-0000000" dir="ltr" inputMode="tel" /></Field>
        <Field label="אימייל"><input required type="email" className={input} value={f.email} onChange={set('email')} placeholder="mail@example.com" dir="ltr" /></Field>
        {!compact && (
          <Field label="נושא הפנייה">
            <select className={cn(input, dark && '[&>option]:text-[var(--ds-ink)]')} value={f.subject} onChange={set('subject')}>
              <option value="">בחירה…</option>
              {subjects.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        )}
      </div>
      <Field label={compact ? 'הודעה (לא חובה)' : 'ההודעה שלכם'}><textarea className={cn(input, 'h-24 py-2')} value={f.message} onChange={set('message')} /></Field>
      <label className="flex items-center gap-2 ds-sm"><input type="checkbox" checked={f.consent} onChange={set('consent')} className="h-4 w-4 accent-[var(--ds-green)]" />אני מאשר/ת קבלת עדכונים ומבצעים מהעסק</label>
      {state === 'error' && <p className="ds-sm text-[var(--ds-danger)]">אירעה שגיאה בשליחה, נסו שוב.</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant={dark ? 'outline' : 'primary'} disabled={state === 'sending'} arrow className={cn(dark && 'min-w-[200px] flex-1 border-0')}>{state === 'sending' ? 'שולח…' : 'שליחת הפנייה'}</Button>
        <WhatsAppButton />
        <CallButton variant={dark ? 'ghost' : 'outline'} label="שיחה מיידית" className={cn(dark && 'border border-white/40 text-white hover:bg-white/10')} />
      </div>
    </form>
  );
}

function MapPanel({ className }) {
  const p = usePage();
  if (!p.addresses[0]) return null;
  return (
    <iframe
      title="מפה"
      className={cn('w-full border-0', className)}
      loading="lazy"
      src={`https://maps.google.com/maps?q=${encodeURIComponent(p.addresses[0])}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
    />
  );
}

// Service B / Products A ("צור קשר · סקיצה ב"): title + details grid, blue form card over a map
export function ContactSplit() {
  const p = usePage();
  return (
    <section id="contact" className="relative overflow-hidden pt-14 lg:pt-20">
      <div className="mx-auto grid max-w-[1488px] gap-10 px-4 pb-14 lg:grid-cols-[1fr_520px] lg:px-6">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <Logo src={p.logo} size="sm" className="h-14 w-14" />
            <p className="ds-xs flex items-center gap-2 font-bold text-[var(--ds-green-text)]"><span className="h-0.5 w-6 bg-current" />פרטי קשר · {p.name}</p>
          </div>
          <h2 className="ds-display">נשמח לחזור אליכם</h2>
          <ContactInfo columns={3} />
        </div>
        {p.acceptsContact && (
          <Card tone="blue" className="relative z-10 p-7 shadow-[var(--ds-shadow-float)]">
            <h3 className="ds-h4 mb-5 text-white">השאירו פרטים ונחזור אליכם</h3>
            <LeadForm dark />
          </Card>
        )}
      </div>
      <MapPanel className="h-[240px] lg:-mt-48 lg:h-[360px]" />
    </section>
  );
}

// Service A: form card + blue details card with map
export function ContactCards() {
  const p = usePage();
  return (
    <Section id="contact">
      <SectionHead title="נשמח לחזור" highlight="אליכם" className="mb-10" />
      <div className={cn('grid gap-6', p.acceptsContact && 'lg:grid-cols-[1fr_420px]')}>
        {p.acceptsContact && (
          <Card className="p-7">
            <h3 className="ds-h3 mb-6">השאירו פרטים ונחזור אליכם</h3>
            <LeadForm />
          </Card>
        )}
        <Card tone="blue" className="flex flex-col gap-6 p-7">
          <div className="flex items-center gap-3">
            <Logo src={p.logo} size="sm" className="h-14 w-14" />
            <h3 className="ds-h3 text-white">פרטי קשר</h3>
          </div>
          <ContactInfo light />
          <MapPanel className="h-[220px] rounded-[var(--ds-r-md)]" />
        </Card>
      </div>
    </Section>
  );
}

// Products B ("נשמח לחזור אליכם"): one card — blue details on the right, short form on the left
export function ContactCompact() {
  const p = usePage();
  return (
    <Section id="contact">
      <Card className="grid overflow-hidden lg:grid-cols-[1fr_1fr]">
        <div className="flex flex-col gap-6 bg-[var(--ds-blue)] p-8 text-white lg:p-10">
          <Logo src={p.logo} size="sm" className="h-16 w-16" />
          <h2 className="ds-h1 text-white">נשמח לחזור אליכם</h2>
          <ContactInfo light columns={2} />
        </div>
        {p.acceptsContact && (
          <div className="p-8 lg:p-10">
            <h3 className="ds-h3 mb-6">השאירו פרטים ונחזור אליכם</h3>
            <LeadForm compact />
          </div>
        )}
      </Card>
    </Section>
  );
}

export { Highlight };
