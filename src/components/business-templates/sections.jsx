import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Phone, Mail, MapPin, Clock, Download, MessageCircle, Heart, Sparkles, ShieldCheck, CircleCheck, ArrowLeft, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import FavoriteButton from '@/components/FavoriteButton';
import { cn } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { base44 } from '@/api/base44Client';
import { Button, Price, RatingPill, Stars, LogoMark, Highlight } from '@/components/ds';
import { usePage } from './context';
import { trackEvent, whatsappHref, submitLead } from './useBusinessPage';
import { pdfToImageUrl } from '@/lib/pdfToImage';
import { isTopicCover } from '@/lib/topicCovers';
import BusinessLikeButton from '@/components/BusinessLikeButton';

// Section-by-section build of the four Figma templates:
// service_a 358:91 · service_b 472:335 · products_a 409:492 · products_b 472:825.
// Rule: titles are plain text exactly as in Figma (no highlight), nothing that isn't in the frame.

// ---------- shared tokens ----------

const BLUE = 'text-[var(--ds-blue)]';
const MUTED = 'text-[var(--ds-ink-muted)]';
const SOFT_SHADOW = 'shadow-[0_0_24.7px_-9px_rgba(0,0,0,0.25)]'; // Figma "צל עדין"
const A_SHADOW = 'shadow-[0_0_19px_rgba(17,69,122,0.15)]';      // service A cards
const HAIR = 'border-[0.5px] border-[rgba(17,69,122,0.5)]';
const TAG = 'inline-flex items-center rounded-full border border-[#fbc403] bg-[#fef3cd] px-[11px] py-[5px] text-[12px] font-medium text-[var(--ds-blue)]';
const GREY_CHIP = 'inline-flex items-center rounded-full bg-[rgba(102,118,135,0.1)] px-3 py-1.5 text-[12px] text-[var(--ds-blue)]';
const NUM_WORD = { 2: 'שני', 3: 'שלושה', 4: 'ארבעה', 5: 'חמישה', 6: 'שישה', 7: 'שבעה', 8: 'שמונה' };
const ADV_ICONS = [Sparkles, ShieldCheck, Heart];

// ---------- building blocks ----------

// Products A: the sticky contact column runs along the whole page, so every section below the hero
// keeps its full-bleed background but insets its content away from the column.
const InsetContext = createContext(false);

export function Section({ id, className, style, inner, children }) {
  const p = usePage();
  const inset = useContext(InsetContext);
  return (
    <section id={id} className={cn('py-14 lg:py-20', className)} style={style}>
      <div className={cn('mx-auto w-full px-4 lg:px-6', p.template === 'service_a' ? 'max-w-[1242px]' : 'max-w-[1488px]', inset && 'lg:pl-[332px]', inner)}>{children}</div>
    </section>
  );
}

function Head({ title, subtitle, link, onLink, linkStyle = 'muted', light, className }) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-2', className)}>
      <div>
        <h2 className={cn('text-[30px] font-black leading-[1.18] lg:text-[37px]', light ? 'text-white' : BLUE)}>{title}</h2>
        {subtitle && <p className="mt-3 text-[13px] text-[rgba(17,69,122,0.7)]"><span className="max-sm:hidden">· </span>{subtitle}</p>}
      </div>
      {link && (
        <button type="button" onClick={onLink} className={cn('hover:underline', linkStyle === 'ink' ? 'text-[13px] text-[var(--ds-blue)]' : 'text-[15px] text-[#737373]')}>
          {link}{linkStyle !== 'ink' && ' ←'}
        </button>
      )}
    </div>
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

// The business logo; without one — its field's icon on a soft yellow disc, until a logo is uploaded
function Logo({ size = 'md', className }) {
  const p = usePage();
  const src = p.logo || p.logoIcon;
  if (!src) return null;
  const s = size === 'lg' ? 'h-[150px] w-[150px] lg:h-[218px] lg:w-[218px] border-[6px]' : size === 'sm' ? 'h-12 w-12 border-2' : size === 'xs' ? 'h-10 w-10' : 'h-[110px] w-[110px] border-4';
  const frame = cn('shrink-0 rounded-full border-white', size !== 'xs' && 'shadow-[var(--ds-shadow-card)]', s, className);
  if (!p.logo) return <span className={cn(frame, 'flex items-center justify-center bg-[#fef3cd]')}><img src={src} alt="" className="h-[66%] w-[66%]" /></span>;
  return <img src={src} alt="" className={cn(frame, 'bg-white object-cover')} />;
}

// "● פתוח עכשיו · א׳-ה׳  09:00 – 18:00": status in muted, hours in ink (all four frames)
function OpenBubble({ className }) {
  const p = usePage();
  if (!p.openStatus) return null;
  const h = p.hours[0] && !p.hours[0].closed ? p.hours[0] : null;
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full bg-white px-[18px] py-3 text-[13px]', SOFT_SHADOW, className)}>
      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', p.openStatus === 'open' ? 'bg-[var(--ds-green)]' : 'bg-[var(--ds-danger)]')} aria-hidden />
      <span className={MUTED}>{p.openStatus === 'open' ? 'פתוח עכשיו' : 'סגור עכשיו'}{h && ` · ${h.label}`}</span>
      {h && <span className={BLUE}>{h.text}</span>}
    </span>
  );
}

function useRating() {
  const p = usePage();
  // design checks only: ?preview_rating=4.9:128 shows sample numbers for a business without recommendations
  const sample = new URLSearchParams(window.location.search).get('preview_rating')?.split(':');
  if (!p.ratings.length && sample?.length === 2) return { avg: Number(sample[0]), count: Number(sample[1]) };
  return { avg: p.avg, count: p.ratings.length };
}

// variant: pill (service A, as requested) | bubble (service B) | lg (products A)
function Rating({ variant = 'pill', className }) {
  const { avg, count } = useRating();
  if (!count) return null;
  if (variant === 'pill') return <RatingPill average={avg} count={count} className={className} />;
  const lg = variant === 'lg';
  return (
    <span className={cn('inline-flex items-center gap-2 bg-white', lg ? 'rounded-[22px] px-[22px] py-[14px]' : 'rounded-full px-[18px] py-3', SOFT_SHADOW, className)}>
      <b className={cn('font-black', BLUE, lg ? 'text-[20px]' : 'text-[18px]')}>★ {avg.toFixed(1)}</b>
      <span className={cn(MUTED, lg ? 'text-[17px]' : 'text-[14px]')}>· {count} {lg ? 'המלצות מהקהילה' : 'המלצות'}</span>
    </span>
  );
}

function GreenCheck({ size = 20 }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-[var(--ds-green)] text-white" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </span>
  );
}

function WhatsAppButton({ size = 'md', className, icon = true, children = 'וואטסאפ' }) {
  const p = usePage();
  if (!p.whatsapp) return null;
  return (
    <Button as="a" size={size} variant="whatsapp" className={className} href={whatsappHref(p.whatsapp.number)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(p.id, 'whatsapp_click')}>
      {icon && <MessageCircle className="h-4 w-4" />}{children}
    </Button>
  );
}

function CallButton({ variant = 'primary', size = 'md', className, label, icon = true, pill }) {
  const p = usePage();
  const phone = p.phones[0];
  if (!phone) return null;
  return (
    <Button as="a" variant={variant} size={size} pill={pill} className={className} href={`tel:${phone.number}`} onClick={() => trackEvent(p.id, 'phone_call')}>
      {icon && <Phone className="h-4 w-4" />}{label || <>חיוג · <span dir="ltr">{phone.number}</span></>}
    </Button>
  );
}

function LeadButton({ variant = 'primary', size = 'md', className, subject, arrow = true, children = 'השאירו פרטים' }) {
  const p = usePage();
  if (!p.acceptsContact) return null;
  return <Button variant={variant} size={size} className={className} arrow={arrow} onClick={() => p.goToContact(subject)}>{children}</Button>;
}

function ShareButton({ className }) {
  const p = usePage();
  return <Button variant="outline" className={cn('border-[#c7c7c7]', className)} onClick={() => sharePage(p.name)}>שיתוף בקהילה</Button>;
}

// ♡ 58 — the same DealLike records the home page uses
function DealLikeButton({ id, className }) {
  const p = usePage();
  const [state, setState] = useState({ liked: false, likes: 0 });
  useEffect(() => {
    if (!id) return;
    let off = false;
    base44.functions.invoke('toggleDealLike', { counts: [id] }).then((r) => { if (!off) setState((s) => ({ ...s, likes: r?.data?.counts?.[id] || 0 })); }).catch(() => {});
    if (p.user?.email) base44.entities.DealLike.filter({ user_email: p.user.email, deal_id: id }).then((rows) => { if (!off && rows?.length) setState((s) => ({ ...s, liked: true })); }).catch(() => {});
    return () => { off = true; };
  }, [id, p.user?.email]);
  if (!id) return null;
  const toggle = async () => {
    if (!p.user) { base44.auth.redirectToLogin(window.location.href); return; }
    setState((s) => ({ liked: !s.liked, likes: Math.max(0, s.likes + (s.liked ? -1 : 1)) }));
    try {
      const res = await base44.functions.invoke('toggleDealLike', { dealId: id });
      const b = res?.data || res;
      if (b && typeof b.likes === 'number') setState({ liked: b.liked, likes: b.likes });
    } catch (_) {}
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={state.liked} className={cn('inline-flex h-11 items-center gap-1.5 rounded-full border border-[#ff6565] bg-white px-[15px] text-[14px] text-[#ff6565]', A_SHADOW, className)}>
      <Heart className={cn('h-4 w-4', state.liked && 'fill-current')} />{state.likes}
    </button>
  );
}

function Chips({ className }) {
  const p = usePage();
  const chips = [p.category, p.city, p.serviceArea && `אזור שירות: ${p.serviceArea}`, p.years && `ותק ${p.years} שנה`].filter(Boolean);
  if (!chips.length) return null;
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {chips.map((c) => <span key={c} className={cn('rounded-full border border-[#c7c7c7] bg-white px-3 py-1 text-[13px]', BLUE, A_SHADOW)}>{c}</span>)}
    </div>
  );
}

function Sparkle({ className }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z" fill="currentColor" /></svg>;
}

// Even 16-point burst (outer r 50, inner r 41), soft rounded tips
const BURST_POINTS = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 ? 41 : 50;
  const a = (Math.PI / 16) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join(' ');

// "מבצע / חדש" sticker: a symmetric yellow burst that sways gently, with a blinking green dot on its corner
function Starburst({ children, className, size = 106, text = 25 }) {
  return (
    <span className={cn('absolute z-10', className)} style={{ width: size, height: size }}>
      <span className="ds-burst-sway absolute inset-0 flex items-center justify-center">
        <svg viewBox="-4 -4 108 108" className="absolute inset-0 h-full w-full drop-shadow-[0_6px_10px_rgba(17,69,122,0.25)]" aria-hidden>
          <polygon points={BURST_POINTS} fill="var(--ds-yellow)" stroke="var(--ds-yellow)" strokeWidth="5" strokeLinejoin="round" />
        </svg>
        <span className="relative font-black leading-none text-[var(--ds-blue)]" style={{ fontSize: text }}>{children}</span>
      </span>
      <span className="absolute right-[12%] top-[12%] flex h-3.5 w-3.5" aria-hidden>
        <span className="ds-dot-blink absolute inset-0 rounded-full bg-[var(--ds-green)]" />
        <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-[var(--ds-green)]" />
      </span>
    </span>
  );
}

// ---------- heroes ----------

// Next to each hero's main button: the like (yellow heart + count), save to favorites, share
async function sharePage(name) {
  try {
    if (navigator.share) await navigator.share({ title: name, text: `מצאתי עסק מעולה בפרסום המונים: ${name}`, url: window.location.href });
    else await navigator.clipboard.writeText(window.location.href);
  } catch (_) {}
}

const ROUND = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(17,69,122,0.25)] bg-white text-[var(--ds-blue)] transition-colors hover:bg-[var(--ds-surface-blue)]';
function HeroLike() {
  const p = usePage();
  return (
    <span className="inline-flex items-center gap-2">
      <BusinessLikeButton businessId={p.id} size="lg" />
      <FavoriteButton businessId={p.id} className={cn(ROUND, 'p-0 hover:scale-100')} />
      <button type="button" onClick={() => sharePage(p.name)} aria-label="שיתוף העסק" title="שיתוף" className={ROUND}><Share2 className="h-5 w-5" /></button>
    </span>
  );
}

// Service A (358:91): text on the right, tall image on the left
export function HeroSplit() {
  const p = usePage();
  return (
    <section className="bg-[rgba(251,196,3,0.10)] py-10 lg:py-14">
      <div className="mx-auto grid max-w-[1242px] items-center gap-10 px-4 lg:grid-cols-[1fr_auto] lg:gap-12 lg:px-6">
        <div className="flex max-w-[560px] flex-col items-start gap-5">
          <Logo />
          <h1 className={cn('text-[32px] font-black leading-[1.12] sm:text-[40px] lg:text-[58px]', BLUE)}>{p.seoH1 || p.name}</h1>
          {p.description && <p className={cn('max-w-[464px] text-[16px] leading-relaxed', MUTED)}>{p.description}</p>}
          <Chips />
          <div className="flex flex-wrap gap-3">
            <LeadButton />
            <WhatsAppButton />
            {p.pdfs.length > 0 && <Button variant="outline" onClick={() => p.scrollTo('catalog')}>לקטלוג</Button>}
            <HeroLike />
          </div>
        </div>
        {p.images[0] && (
          <div className="relative mx-auto w-full max-w-[560px] lg:w-[440px] xl:w-[560px]">
            <Slides images={p.images} alt={p.name} className="aspect-square w-full rounded-[var(--ds-r-xl)]" />
            <OpenBubble className="absolute right-4 top-4" />
            <Rating className="absolute bottom-9 left-4 lg:bottom-5 lg:left-5" />
          </div>
        )}
      </div>
    </section>
  );
}

// Service B (472:335) + Products A: wide image, logo overlapping, centered title
export function HeroBanner() {
  const p = usePage();
  return (
    <section className="bg-[var(--ds-surface-cream)] pb-12 pt-6">
      <div className="mx-auto max-w-[1632px] px-4 lg:px-6">
        {p.images[0] && (
          <div className="relative">
            <Slides images={p.images} alt={p.name} className={cn('h-[260px] w-full rounded-[28px] sm:h-[360px] lg:h-[470px] lg:rounded-[40px]', SOFT_SHADOW)} />
            <div className="absolute left-5 top-5 flex flex-col items-end gap-2">
              <OpenBubble />
              <Rating variant="bubble" />
            </div>
          </div>
        )}
        <div className={cn('flex flex-col items-center gap-4 text-center', p.images[0] && (p.logo || p.logoIcon) ? '-mt-[75px] lg:-mt-[109px]' : 'mt-8')}>
          <Logo size="lg" className="relative" />
          <h1 className={cn('mt-2 text-[32px] font-black leading-[1.12] sm:text-[44px] lg:text-[68px]', BLUE)}>{p.name}</h1>
          {p.description && <p className={cn('max-w-[560px] text-[16px] leading-relaxed', BLUE)}>{p.description}</p>}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {/* Products A uses this hero too (her call, 21.11.2026): with products, the main button goes to them */}
            {p.template === 'products_a' && p.products.length > 0
              ? <Button size="lg" arrow className="px-[44px] text-[17px]" onClick={() => p.scrollTo('products')}>לרכישה</Button>
              : <LeadButton size="lg" className="px-[44px] text-[17px]" />}
            <HeroLike />
          </div>
        </div>
      </div>
    </section>
  );
}

// Products A (409:492): full-bleed photo under a light blue veil, centered copy
export function HeroDark() {
  const p = usePage();
  return (
    <section className="relative flex min-h-[460px] items-center justify-center overflow-hidden bg-[var(--ds-blue)] lg:min-h-[760px]">
      {p.images[0] && <Slides images={p.images} alt={p.name} dots={false} className="!absolute inset-0 h-full w-full" />}
      <div className="absolute inset-0 bg-[rgba(17,69,122,0.66)] lg:bg-[rgba(17,69,122,0.28)]" aria-hidden />
      <div className="relative flex flex-col items-center gap-5 px-4 pb-28 pt-14 text-center text-white lg:py-16">
        <Logo />
        <OpenBubble />
        <h1 className="text-[34px] font-black leading-[1.15] text-white [text-shadow:0_2px_12px_rgba(0,0,0,.35)] sm:text-[44px] lg:text-[76px]">{p.name}</h1>
        {p.description && <p className="max-w-[720px] text-[16px] leading-snug sm:text-[18px] text-white [text-shadow:0_1px_8px_rgba(0,0,0,.3)] lg:text-[22px]">{p.description}</p>}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {p.products.length > 0
            ? <Button variant="yellow" size="lg" arrow className="px-10 text-[17px] font-black" onClick={() => p.scrollTo('products')}>לרכישה</Button>
            : <LeadButton variant="yellow" size="lg" className="px-10 text-[17px] font-black" />}
          <HeroLike />
        </div>
      </div>
      <Rating variant="lg" className="absolute bottom-6 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0" />
    </section>
  );
}

// Products B (472:825): copy on the right, one large rotating image on the left (was a 2×2 grid)
export function HeroGrid() {
  const p = usePage();
  const hasImg = Boolean(p.images[0]);
  return (
    <section className="bg-[rgba(251,196,3,0.10)] pb-14 pt-12 lg:pt-[72px]">
      <div className={cn('mx-auto grid max-w-[1488px] items-center gap-10 px-4 lg:px-6', hasImg && 'lg:grid-cols-[minmax(0,620px)_minmax(0,560px)] lg:justify-center lg:gap-16')}>
        <div className="flex flex-col items-start gap-6">
          {(p.logo || p.logoIcon || p.category) && (
            <span className={cn('inline-flex items-center gap-3 rounded-full bg-white py-2 pe-4 ps-2 text-[16px] font-bold', BLUE, SOFT_SHADOW, !(p.logo || p.logoIcon) && 'ps-4')}>
              <Logo size="xs" />
              {p.category}
            </span>
          )}
          <h1 className={cn('text-[32px] font-black leading-[1.12] sm:text-[44px] lg:text-[68px]', BLUE)}>{p.name}</h1>
          {p.description && <p className={cn('max-w-[560px] text-[16px] leading-[1.6]', BLUE)}>{p.description}</p>}
          <OpenBubble />
          <div className="flex flex-wrap items-center gap-3">
            {p.products.length > 0
              ? <Button size="lg" arrow className="px-11 text-[17px]" onClick={() => p.scrollTo('products')}>לרכישה</Button>
              : <LeadButton size="lg" className="px-11 text-[17px]" />}
            <HeroLike />
          </div>
        </div>
        {hasImg && (
          <div className="relative mx-auto w-full max-w-[560px]">
            <Slides images={p.images} alt={p.name} className={cn('aspect-square w-full rounded-[var(--ds-r-xl)]', SOFT_SHADOW)} />
            <Rating className="absolute bottom-9 left-4 lg:bottom-5 lg:left-5" />
          </div>
        )}
      </div>
    </section>
  );
}

// ---------- strips ----------

// Scrolling strip built from the business tags (A: yellow pills at 50%, B: yellow ribbon "חדש ✦ tag ✦")
export function TagTicker({ variant = 'strip' }) {
  const p = usePage();
  if (p.tags.length < 3) return null; // with 1–2 tags the strip just repeats the same word
  const row = [...p.tags, ...p.tags];
  const strip = variant === 'strip';
  return (
    <div className={cn('overflow-hidden', strip ? 'bg-[var(--ds-yellow)] py-4' : 'bg-white py-12')} dir="rtl">
      {/* slow, steady pace (~30px/s) whatever the number of tags (Mendi: it was too fast, 29.11.2026) */}
      <div className={cn('ds-marquee flex w-max whitespace-nowrap', strip ? 'gap-7' : 'gap-[7px] opacity-50')} style={{ animationDuration: `${Math.max(p.tags.length * 20, 80)}s` }}>
        {[row, row].map((r, k) => (
          <div key={k} className={cn('flex', strip ? 'gap-7' : 'gap-[7px]')} aria-hidden={k === 1}>
            {r.map((t, i) => (
              strip
                ? <span key={i} className={cn('flex items-center gap-7 text-[20px]', BLUE)}><b className="font-black">חדש</b><span aria-hidden className="text-[16px] text-[rgba(17,69,122,0.5)]">✦</span><span className="font-medium">{t}</span><span aria-hidden className="text-[16px] text-[rgba(17,69,122,0.5)]">✦</span></span>
                : <span key={i} className={cn('rounded-full bg-[#fbc403] px-[14px] py-[5px] text-[18px]', BLUE)}>חדש · {t}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- deal / what's new ----------

function dealBadge(deal) {
  if (!deal?.ends_at) return null;
  const d = new Date(deal.ends_at);
  return `תקף עד ${d.getDate()}.${d.getMonth() + 1}`;
}

// Landscape video between the 2nd and 3rd sections of every template (her call, 23.11.2026); hidden without a video.
// A portrait upload still fits: it's letterboxed on the blue frame instead of being cropped.
export function VideoSection() {
  const p = usePage();
  if (!p.video) return null;
  return (
    <Section id="video" className="lg:!py-[60px]">
      <div className="mx-auto w-full max-w-[1080px] overflow-hidden rounded-[23px] bg-[var(--ds-blue)] shadow-[0_10px_34px_rgba(17,69,122,0.14)]">
        <video
          src={p.video}
          controls
          preload="metadata"
          playsInline
          poster={p.images?.find((u) => !isTopicCover(u))}
          className="aspect-video h-full w-full object-contain"
        />
      </div>
    </Section>
  );
}

// Service templates: the section has no title in Figma; product templates: "מה חדש אצלנו"
export function DealSection() {
  const p = usePage();
  const t = p.template;
  const d = t === 'products_a' || t === 'products_b' ? p.newsDeal : p.deal;
  const pdfImg = useCatalogCover(d?.pdf_url ? { url: d.pdf_url } : null);
  if (!d) return null;
  const img = d.image_url || pdfImg;
  const points = [d.included, d.suits, d.terms].filter(Boolean);
  const burst = d.kind === 'new' ? 'חדש' : 'מבצע';
  const buttons = (like) => (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      {d.file_url && <Button as="a" href={d.file_url} target="_blank" rel="noopener noreferrer">לצפייה במבצע</Button>}
      <LeadButton variant={d.file_url ? 'outline' : 'primary'} subject={d.title}>{d.kind === 'new' ? 'רוצה לשמוע פרטים' : 'אשמח לשמוע על המבצע'}</LeadButton>
      <ShareButton />
      {like && <DealLikeButton id={d.id} />}
    </div>
  );

  if (t === 'service_a') {
    return (
      <Section id="deal" className="!pt-0 lg:!pb-[60px]">
        <div className="flex flex-col gap-[26px] lg:flex-row-reverse lg:items-stretch">
          {img && (
            <div className="relative mx-auto w-full max-w-[400px] lg:mx-0 lg:w-[400px] lg:shrink-0">
              <Img src={img} alt={d.title} className="aspect-[210/297] w-full rounded-[23px]" />
              <Starburst size={106} text={25} className="-bottom-8 right-4 rotate-12 sm:-right-10">{burst}</Starburst>
            </div>
          )}
          <div className={cn('flex flex-1 flex-col items-start justify-center gap-5 rounded-[23px] bg-white p-7 lg:p-[52px]', HAIR, A_SHADOW)}>
            {dealBadge(d) && <span className={cn('rounded-full bg-white px-3 py-1 text-[13px]', BLUE, A_SHADOW)}>{dealBadge(d)}</span>}
            <h3 className={cn('text-[30px] font-black leading-[1.18] lg:text-[42px]', BLUE)}>{d.title}</h3>
            {d.description && <p className={cn('max-w-[600px] text-[16px] leading-[1.6] lg:text-[18px]', MUTED)}>{d.description}</p>}
            {points.length > 0 && (
              <ul className="w-full divide-y divide-[rgba(17,69,122,0.1)] border-y border-[rgba(17,69,122,0.1)]">
                {points.map((x) => <li key={x} className={cn('flex items-center gap-3 py-3.5 text-[16px] lg:text-[17px]', BLUE)}><CircleCheck className="h-[25px] w-[25px] shrink-0" strokeWidth={1.5} />{x}</li>)}
              </ul>
            )}
            {buttons(true)}
          </div>
        </div>
      </Section>
    );
  }

  if (t === 'products_a') {
    return (
      <Section id="deal" className="bg-[rgba(251,196,3,0.06)] lg:!py-[72px]">
        <Head title={<>מה <Highlight>חדש אצלנו</Highlight></>} className="mb-8" />
        <div className="flex flex-col gap-8 lg:flex-row lg:items-stretch">
          {img && (
            <div className="relative mx-auto w-full max-w-[400px] lg:mx-0 lg:w-[380px] lg:shrink-0">
              <Img src={img} alt={d.title} className="aspect-[210/297] w-full rounded-[24px]" />
              <Starburst size={106} text={25} className="left-2 top-[72%] -rotate-12 sm:-left-10">{burst}</Starburst>
            </div>
          )}
          <div className={cn('flex flex-1 flex-col items-start gap-5 rounded-[28px] bg-white px-7 pb-10 pt-8 lg:min-h-[420px] lg:px-11 lg:py-11', HAIR, SOFT_SHADOW)}>
            {/* the section title already says "חדש" — no small kind chip */}
            {dealBadge(d) && <span className={cn('rounded-full border border-[#c7c7c7] bg-white px-[14px] py-1.5 text-[13px]', BLUE)}>{dealBadge(d)}</span>}
            <h3 className={cn('text-[32px] font-black leading-[1.2] lg:text-[40px]', BLUE)}>{d.title}</h3>
            {d.description && <p className={cn('text-[17px] leading-[1.5]', MUTED)}>{d.description}</p>}
            {points.length > 0 && (
              <ul className="w-full divide-y divide-[rgba(17,69,122,0.1)] border-y border-[rgba(17,69,122,0.1)]">
                {points.map((x) => <li key={x} className={cn('flex items-center gap-3 py-3.5 text-[16px] lg:text-[17px]', BLUE)}><CircleCheck className="h-7 w-7 shrink-0" strokeWidth={1.5} />{x}</li>)}
              </ul>
            )}
            <div className="mt-auto w-full">{buttons(true)}</div>
          </div>
        </div>
      </Section>
    );
  }

  // service_b (no title) and products_b ("מה חדש אצלנו"): no card, image on the left
  const prodB = t === 'products_b';
  return (
    <Section id="deal" className={prodB ? 'lg:!pb-24 lg:!pt-12' : 'lg:!pb-24 lg:!pt-16'}>
      {prodB && <Head title={<>מה <Highlight>חדש אצלנו</Highlight></>} className="mb-5" />}
      <div className={cn('grid items-center gap-12', img && 'lg:grid-cols-[1fr_480px]')}>
        <div className="flex flex-col items-start gap-5 lg:gap-6">
          <div className="flex flex-wrap gap-2">
            {!prodB && <span className={TAG}>{d.kind === 'new' ? 'חדש' : 'מבצע חדש'}</span>}
            {dealBadge(d) && <span className={GREY_CHIP}>{dealBadge(d)}</span>}
          </div>
          <h3 className={cn('text-[32px] font-black leading-[1.15] lg:text-[50px]', BLUE)}>{d.title}</h3>
          {d.description && <p className="max-w-[640px] text-[16px] font-light leading-[1.6] text-black lg:text-[18px]">{d.description}</p>}
          {points.length > 0 && (prodB ? (
            <ul className="flex flex-col gap-4">
              {points.map((x) => <li key={x} className={cn('flex items-center gap-3 text-[17px] font-medium lg:text-[18px]', BLUE)}><span className="h-2 w-2 shrink-0 rounded-full bg-[var(--ds-green)]" aria-hidden />{x}</li>)}
            </ul>
          ) : (
            <ul className="flex flex-col gap-4">
              {points.map((x) => <li key={x} className={cn('flex items-center gap-3 text-[17px] font-medium lg:text-[18px]', BLUE)}><GreenCheck size={24} />{x}</li>)}
            </ul>
          ))}
          {buttons(false)}
        </div>
        {img && (
          <div className="relative mx-auto w-full max-w-[420px] lg:mx-0 lg:justify-self-end">
            <Img src={img} alt={d.title} className={cn('aspect-[210/297] w-full rounded-[32px]', SOFT_SHADOW)} />
            <Starburst size={127} text={30} className="-bottom-10 right-4 rotate-[10deg] sm:-right-8">{burst}</Starburst>
          </div>
        )}
      </div>
    </Section>
  );
}

// ---------- "זה בשבילכם אם…" ----------

export function AudienceSection() {
  const p = usePage();
  if (!p.audience.length) return null;
  const a = p.template === 'service_a';
  return (
    <Section id="audience" className={a ? 'bg-[rgba(251,196,3,0.06)] lg:!py-[60px]' : 'bg-[var(--ds-surface-cream)] lg:!py-24'}>
      <Head title="זה בשבילכם אם…" className={a ? 'mb-6' : 'mb-9'} />
      <div className={cn('flex flex-wrap justify-center', a ? 'gap-5' : 'gap-6')}>
        {p.audience.map((x) => (a ? (
          <div key={x.title} className="flex w-full flex-col gap-2.5 rounded-[20px] bg-[var(--ds-surface-blue)] p-[26px] max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:gap-x-4 max-sm:gap-y-1 max-sm:p-5 max-sm:[&>span]:row-span-2 sm:w-[calc(50%-10px)] lg:w-auto lg:flex-1">
            <span className="relative flex h-[53px] w-[53px] items-center justify-center rounded-full bg-[var(--ds-blue)] text-white">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[var(--ds-green)]" aria-hidden />
            </span>
            <h3 className={cn('text-[18px] font-black', BLUE)}>{x.title}</h3>
            {x.text && <p className={cn('text-[14px] leading-relaxed', MUTED)}>{x.text}</p>}
          </div>
        ) : (
          <div key={x.title} className={cn('w-full overflow-hidden rounded-[25px] bg-white sm:w-[calc(50%-12px)]', p.audience.length !== 4 ? 'lg:w-[calc(33.333%-16px)]' : 'lg:w-[calc(50%-12px)]', SOFT_SHADOW)}>
            <div className="h-2 bg-[var(--ds-yellow)]" aria-hidden />
            <div className="flex flex-col gap-3.5 px-8 pb-[34px] pt-[30px] max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:gap-x-4 max-sm:gap-y-1.5 max-sm:px-5 max-sm:pb-6 max-sm:pt-5 max-sm:[&>span]:row-span-2">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ds-blue)] text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[var(--ds-green)]" aria-hidden />
              </span>
              <h3 className={cn('text-[22px] font-bold leading-[1.3]', BLUE)}>{x.title}</h3>
              {x.text && <p className="text-[15px] font-light leading-[1.6] text-black">{x.text}</p>}
            </div>
          </div>
        )))}
      </div>
    </Section>
  );
}

// ---------- "מה אנחנו עושים - ובמה אנחנו שונים" ----------

export function WhatWeDoSection() {
  const p = usePage();
  const html = useMemo(() => (p.detailsHtml ? sanitizeHtml(p.detailsHtml) : null), [p.detailsHtml]);
  const hasMain = p.detailsHtml || p.steps.length;
  if (!hasMain && !p.advantages.length) return null;
  const a = p.template === 'service_a';
  const n = p.advantages.length;
  // without advantages the section title is already "מה אנחנו עושים", so the card drops its own (her call, 29.11.2026)
  const title = n ? (a ? 'מה אנחנו עושים - ובמה אנחנו שונים' : 'מה אנחנו עושים — ובמה אנחנו שונים') : 'מה אנחנו עושים';
  const subtitle = !a && n > 1 && NUM_WORD[n] ? `${NUM_WORD[n]} בידולים${p.steps.length ? ' ותהליך עבודה ברור' : ''}` : null;

  if (a) {
    return (
      <Section id="about" className="lg:!py-[60px]">
        <Head title={title} className="mb-6" />
        <div className={cn('grid gap-[26px]', hasMain && n && 'lg:grid-cols-[1fr_464px]')}>
          {hasMain && (
            <div className={cn('flex flex-col gap-5 rounded-[23px] bg-white p-7 lg:p-[33px]', HAIR, A_SHADOW)}>
              {n > 0 && <h3 className={cn('text-[22px] font-black', BLUE)}>מה אנחנו עושים</h3>}
              {html && <div className={cn('text-[15px] leading-relaxed [&_a]:underline [&_p]:mb-2', MUTED)} dangerouslySetInnerHTML={{ __html: html }} />}
              {p.steps.length > 0 && (
                <ol className="relative flex flex-col gap-4 before:absolute before:bottom-4 before:right-[14px] before:top-4 before:w-px before:bg-[rgba(17,69,122,0.2)]">
                  {p.steps.map((s, i) => (
                    <li key={s.title} className="relative flex items-center gap-3">
                      <span className={cn('flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[14px] text-white', i === p.steps.length - 1 ? 'bg-[var(--ds-green)]' : 'bg-[var(--ds-blue)]')}>{i + 1}</span>
                      <p className={cn('text-[14px]', BLUE)}>{s.title}{s.text && <span className={MUTED}> · {s.text}</span>}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
          {n > 0 && (
            <div className="flex flex-col gap-[13px]">
              {p.advantages.map((x, i) => {
                const Icon = ADV_ICONS[i % ADV_ICONS.length];
                return (
                  <div key={x.title} className={cn('flex flex-col gap-2 rounded-[20px] p-[22px]', i === 0 ? 'bg-[var(--ds-blue)]' : 'bg-[var(--ds-surface-blue)]')}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Icon className="h-5 w-5" /></span>
                      <h3 className={cn('text-[16px] font-black', i === 0 ? 'text-white' : BLUE)}>{x.title}</h3>
                    </div>
                    {x.text && <p className={cn('text-[13px] leading-relaxed', i === 0 ? 'text-white/[0.78]' : MUTED)}>{x.text}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Section>
    );
  }

  return (
    <Section id="about" className="lg:!py-24">
      <Head title={title} subtitle={subtitle} className="mb-9" />
      <div className={cn('grid gap-8', hasMain && n && 'lg:grid-cols-[620px_1fr]')}>
        {hasMain && (
          <div className={cn('flex flex-col gap-6 rounded-[32px] bg-[var(--ds-blue)] p-8 text-white lg:p-11', SOFT_SHADOW)}>
            {n > 0 && <h3 className="text-[28px] font-black text-white lg:text-[32px]">מה אנחנו עושים</h3>}
            {html && <div className="text-[15px] leading-relaxed text-white/80 [&_a]:underline [&_p]:mb-2" dangerouslySetInnerHTML={{ __html: html }} />}
            {p.steps.length > 0 && (
              <ol className="relative flex flex-col gap-5 before:absolute before:bottom-5 before:right-[18px] before:top-5 before:w-[2px] before:bg-white/25">
                {p.steps.map((s, i) => (
                  <li key={s.title} className="relative flex items-start gap-4">
                    <span className={cn('flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[16px] font-black', i === p.steps.length - 1 ? 'bg-[var(--ds-green)] text-white' : 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]')}>{i + 1}</span>
                    <div className="pt-1.5">
                      <p className="text-[17px] font-semibold text-white">{s.title}</p>
                      {s.text && <p className="text-[13px] text-white/60">{s.text}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
        {n > 0 && (
          <div className="flex flex-col gap-[18px]">
            {p.advantages.map((x, i) => {
              const Icon = ADV_ICONS[i % ADV_ICONS.length];
              return (
                <div key={x.title} className="flex items-center gap-5 rounded-[20px] border border-[rgba(17,69,122,0.15)] bg-white py-6 pe-7 ps-6">
                  <span className={cn('flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl text-[var(--ds-blue)]', i === 0 ? 'bg-[var(--ds-yellow)]' : 'bg-[rgba(251,196,3,0.25)]')}><Icon className="h-8 w-8" /></span>
                  <div>
                    <h3 className={cn('text-[20px] font-bold', BLUE)}>{x.title}</h3>
                    {x.text && <p className="mt-1 text-[14px] font-light leading-[1.55] text-black">{x.text}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Section>
  );
}

// ---------- "היתרונות שלנו" (product templates) ----------

export function AdvantagesSection({ variant = 'numbers' }) {
  const p = usePage();
  const n = p.advantages.length;
  if (!n) return null;
  const cards = variant === 'cards';
  const subtitle = NUM_WORD[n] ? `הסיבה לבחור דווקא בנו — ${NUM_WORD[n]} ${cards ? 'יתרונות קצרים וברורים' : 'דברים שעושים את ההבדל'}` : 'הסיבה לבחור דווקא בנו';
  if (cards) {
    return (
      <Section id="advantages" className="bg-[#fffcf0] lg:!py-10">
        <Head title="היתרונות שלנו" subtitle={subtitle} className="mb-7" />
        <div className={cn('grid gap-3', n > 1 && 'sm:grid-cols-2', n === 3 && 'lg:grid-cols-3', n >= 4 && 'lg:grid-cols-4')}>
          {p.advantages.map((x, i) => {
            const Icon = ADV_ICONS[i % ADV_ICONS.length];
            return (
              <div key={x.title} className={cn('flex flex-col gap-1.5 rounded-[19px] p-5', i === 0 ? 'bg-[var(--ds-blue)]' : 'bg-[var(--ds-surface-blue)]')}>
                <div className="flex items-center gap-[9px]">
                  <span className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Icon className="h-5 w-5" /></span>
                  <h3 className={cn('text-[16px] font-black leading-[1.4]', i === 0 ? 'text-white' : BLUE)}>{x.title}</h3>
                </div>
                {x.text && <p className={cn('text-[13px] leading-[1.4]', i === 0 ? 'text-white/[0.78]' : MUTED)}>{x.text}</p>}
              </div>
            );
          })}
        </div>
      </Section>
    );
  }
  return (
    <Section id="advantages" className="bg-[var(--ds-surface-cream)] lg:!py-24">
      <Head title="היתרונות שלנו" subtitle={subtitle} className="mb-9" />
      <div className={cn('grid gap-8 lg:gap-0', n > 1 && 'sm:grid-cols-2', n > 2 && 'lg:grid-cols-3')}>
        {p.advantages.map((x, i) => (
          <div key={x.title} className="flex flex-col gap-3.5 border-[rgba(17,69,122,0.15)] lg:border-s lg:px-11 lg:first:border-s-0 lg:first:ps-0">
            <span className="text-[72px] font-black leading-none text-[var(--ds-yellow)]">{String(i + 1).padStart(2, '0')}</span>
            <h3 className={cn('text-[22px] font-bold', BLUE)}>{x.title}</h3>
            {x.text && <p className="text-[15px] font-light leading-[1.6] text-black">{x.text}</p>}
          </div>
        ))}
      </div>
    </Section>
  );
}

// ---------- "למה דווקא עכשיו" countdown (product templates) ----------

function useCountdown(end) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, new Date(end).getTime() - now);
  return { days: Math.floor(ms / 864e5), hours: Math.floor(ms / 36e5) % 24, minutes: Math.floor(ms / 6e4) % 60 };
}

export function UrgencyBanner() {
  const p = usePage();
  const d = p.countdownDeal;
  const left = useCountdown(d?.ends_at || Date.now());
  if (!d?.ends_at) return null;
  const a = p.template === 'products_a';
  const points = [d.included, d.suits, d.terms].filter(Boolean);
  const units = [[left.days, 'ימים'], [left.hours, 'שעות'], [left.minutes, 'דקות']];
  const sparkles = (
    <>
      <Sparkle className="absolute -right-6 top-6 h-5 w-5 text-white" />
      <Sparkle className="absolute -left-8 top-1/3 h-7 w-7 text-white" />
      <Sparkle className="absolute -bottom-4 right-10 h-4 w-4 text-white" />
      <Sparkle className="absolute -top-6 left-16 h-3.5 w-3.5 text-white" />
    </>
  );
  return (
    <Section id="now" className="lg:!pb-12 lg:!pt-[60px]">
      <div className="grid items-center gap-12 rounded-[36px] bg-[linear-gradient(270deg,#fbc403,#ffdb40)] p-7 lg:grid-cols-[1fr_auto] lg:py-9 lg:pe-[120px] lg:ps-[90px]">
        <div className="flex flex-col items-start gap-5">
          <h2 className={cn('max-w-[700px] text-[36px] font-black leading-[1.1] lg:text-[56px]', BLUE)}>{d.title}</h2>
          {d.description && <p className="max-w-[640px] text-[18px] leading-[1.45] text-[rgba(17,69,122,0.85)] lg:text-[20px]">{d.description}</p>}
          {points.length > 0 && (
            <ul className="flex flex-col gap-3.5">
              {points.map((x) => <li key={x} className={cn('flex items-center gap-3 text-[16px] font-semibold lg:text-[17px]', BLUE)}><CircleCheck className="h-6 w-6 shrink-0" strokeWidth={1.75} />{x}</li>)}
            </ul>
          )}
          <LeadButton subject={d.title} size="lg" className="px-9 text-[17px] font-black">אשמח לשמוע על המבצע</LeadButton>
        </div>

        {a ? (
          // Products A: a white catalog-cover card, countdown in its blue header
          <div className={cn('relative mx-auto w-[290px] -rotate-3', !d.image_url && 'h-[357px]')}>
            {sparkles}
            <div className="relative flex h-full flex-col overflow-hidden rounded-[15px] bg-white shadow-[0_13px_33px_rgba(17,69,122,0.25)]">
              <div className="flex h-[128px] shrink-0 items-center justify-center gap-2 bg-[var(--ds-blue)] px-3" dir="rtl">
                {units.map(([v, l]) => (
                  <div key={l} className="flex h-[92px] w-[78px] flex-col items-center justify-center rounded-[14px] bg-white">
                    <b className={cn('text-[40px] font-black leading-none', BLUE)}>{String(v).padStart(2, '0')}</b>
                    <span className="text-[13px] text-[rgba(17,69,122,0.75)]">{l}</span>
                  </div>
                ))}
              </div>
              {d.image_url ? <Img src={d.image_url} alt={d.title} className="aspect-[210/297] w-full" /> : (
                <div className="flex flex-1 flex-col gap-3 p-6" aria-hidden>
                  <span className="h-2.5 w-3/4 rounded-full bg-[#eef3f9]" />
                  <span className="h-2.5 w-1/2 rounded-full bg-[#eef3f9]" />
                  <span className="h-2.5 w-2/3 rounded-full bg-[#eef3f9]" />
                </div>
              )}
            </div>
            <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[var(--ds-green)]" aria-hidden />
            <Starburst size={100} text={25} className="-bottom-8 left-0 -rotate-[10deg] sm:-left-10">מבצע</Starburst>
          </div>
        ) : (
          // Products B: a white ticket, blue top with flip tiles, notches and a perforation line
          <div className={cn('relative mx-auto w-full max-w-[284px] -rotate-3', !d.image_url && 'h-[360px]')}>
            {sparkles}
            <div className="relative h-full overflow-hidden rounded-[26px] bg-white shadow-[0_13px_33px_rgba(17,69,122,0.25)]">
              <div className="flex h-[164px] flex-col items-center justify-center gap-2.5 bg-[var(--ds-blue)] px-4">
                <p className="flex items-center gap-2 self-start text-[13px] font-medium text-white/75"><span className="h-2.5 w-2.5 rounded-full bg-[var(--ds-green)]" aria-hidden />ההצעה מסתיימת בעוד</p>
                <div className="flex gap-2" dir="rtl">
                  {units.map(([v, l]) => (
                    <div key={l} className="flex flex-col items-center gap-1">
                      <div className="relative flex h-[78px] w-[74px] items-center justify-center overflow-hidden rounded-[14px] bg-[linear-gradient(#fff_50%,#edf2fa_50%)]">
                        <b className={cn('text-[40px] font-black leading-none', BLUE)}>{String(v).padStart(2, '0')}</b>
                        <span className="absolute inset-x-0 top-1/2 h-px bg-[rgba(17,69,122,0.12)]" aria-hidden />
                      </div>
                      <span className="text-[13px] text-white/80">{l}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute inset-x-6 top-[184px] border-t-2 border-dashed border-[rgba(17,69,122,0.18)]" aria-hidden />
              {d.image_url && <div className="px-6 pb-6 pt-[40px]"><Img src={d.image_url} alt={d.title} className="aspect-[210/297] w-full rounded-[16px]" /></div>}
            </div>
            <span className="absolute -left-4 top-[172px] h-6 w-6 rounded-full bg-[#fdcf1f]" aria-hidden />
            <span className="absolute -right-4 top-[172px] h-6 w-6 rounded-full bg-[#fdcf1f]" aria-hidden />
          </div>
        )}
      </div>
    </Section>
  );
}

// ---------- catalog download (service templates) ----------

// The catalog's opening page as an image: the owner's cover if set, otherwise page 1 of the PDF itself
function useCatalogCover(main) {
  const [rendered, setRendered] = useState(null);
  useEffect(() => {
    if (!main?.url || main.cover) return undefined;
    let off = false;
    pdfToImageUrl(main.url).then((img) => { if (!off) setRendered(img); }).catch(() => {});
    return () => { off = true; };
  }, [main?.url, main?.cover]);
  return main?.cover || rendered;
}

export function CatalogBanner() {
  const p = usePage();
  const cover = useCatalogCover(p.pdfs[0]);
  if (!p.pdfs.length) return null;
  const a = p.template === 'service_a';
  const main = p.pdfs[0];
  const open = () => window.open(main.url, '_blank', 'noopener');
  // a straight download, no form (her call, 19.11.2026)
  const download = (props) => (
    <Button as="a" href={main.url} target="_blank" rel="noopener noreferrer" download {...props}>
      <Download className="h-4 w-4" />להורדת הקטלוג
    </Button>
  );
  // the other files: quiet download buttons with the file name
  const others = p.pdfs.length > 1 && (
    <ul className="flex flex-wrap gap-2 pt-1">
      {p.pdfs.slice(1).map((f) => (
        <li key={f.url}>
          <a href={f.url} target="_blank" rel="noopener noreferrer" download
            className={cn('inline-flex h-9 items-center gap-2 rounded-full border border-[rgba(17,69,122,0.2)] bg-white/70 px-4 text-[13px] transition-colors hover:border-[var(--ds-blue)] hover:bg-white', BLUE)}>
            <Download className="h-3.5 w-3.5 opacity-70" />{f.name || f.original_filename || 'קובץ נוסף'}
          </a>
        </li>
      ))}
    </ul>
  );

  if (a) {
    return (
      <Section id="catalog" className="lg:!py-[60px]">
        <div className="grid items-center gap-10 rounded-[26px] bg-[rgba(251,196,3,0.06)] px-6 py-8 lg:grid-cols-[1fr_auto] lg:px-10 lg:py-9">
          <div className="flex flex-col items-start gap-4">
            <h2 className={cn('text-[28px] font-extrabold leading-[1.22] lg:text-[32px]', BLUE)}>הורידו את {main.name || 'הקטלוג המלא'}</h2>
            {main.description && <p className="max-w-[514px] text-[14px] leading-relaxed text-[rgba(17,69,122,0.75)]">{main.description}</p>}
            {main.highlights.length > 0 && <ul className="flex flex-col gap-1.5">{main.highlights.map((x) => <li key={x} className={cn('text-[14px] font-semibold', BLUE)}>✓&nbsp; {x}</li>)}</ul>}
            {download({})}
            {others}
          </div>
          <button type="button" onClick={open} className="mx-auto flex flex-col items-center gap-4" aria-label={`פתיחת ${main.name || 'הקטלוג'}`}>
            <span className="flex h-[357px] w-[282px] -rotate-[4deg] flex-col overflow-hidden rounded-[15px] bg-white text-start shadow-[0_13px_33px_rgba(17,69,122,0.25)]">
              {cover ? <img src={cover} alt={main.name || 'עמוד הפתיחה של הקטלוג'} className="h-full w-full object-cover object-top" /> : (
                <>
                  <span className="relative flex h-[60%] items-center justify-center bg-[var(--ds-blue)]"><LogoMark className="h-24 w-auto" /></span>
                  <span className="flex flex-1 flex-col justify-center gap-1 px-5">
                    <b className={cn('text-[18px] font-black leading-tight', BLUE)}>{main.name || 'הקטלוג המלא'}</b>
                    <span className={cn('text-[12px]', MUTED)}>{p.name}</span>
                  </span>
                </>
              )}
            </span>
          </button>
        </div>
      </Section>
    );
  }

  const backImg = p.images[0] || cover;
  return (
    <Section id="catalog" className="bg-[rgba(251,196,3,0.12)] lg:!py-24">
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-col items-start gap-5">
          <h2 className={cn('max-w-[640px] text-[32px] font-black leading-[1.18] lg:text-[44px]', BLUE)}>הורידו את {main.name || 'הקטלוג המלא'}</h2>
          {main.description && <p className={cn('max-w-[640px] text-[16px] leading-relaxed', BLUE)}>{main.description}</p>}
          {main.highlights.length > 0 && <ul className="flex w-full max-w-[640px] flex-col gap-3 sm:flex-row sm:justify-between">{main.highlights.map((x) => <li key={x} className={cn('flex items-center gap-2.5 text-[16px] font-semibold', BLUE)}><GreenCheck size={24} />{x}</li>)}</ul>}
          {download({ size: 'lg', className: 'px-[34px] text-[16px]' })}
          {others}
        </div>
        <button type="button" onClick={open} className="relative mx-auto h-[440px] w-[330px] origin-center scale-[.8] sm:scale-100" aria-label={`פתיחת ${main.name || 'הקטלוג'}`}>
          <span className="absolute inset-0 -rotate-12 overflow-hidden rounded-[22px] bg-[var(--ds-surface-blue)] shadow-[var(--ds-shadow-card)]" aria-hidden>
            {backImg && <img src={backImg} alt="" className="h-full w-full object-cover" />}
          </span>
          <span className="absolute inset-0 -rotate-[5deg] rounded-[22px] border border-[rgba(17,69,122,0.12)] bg-white shadow-[var(--ds-shadow-card)]" aria-hidden />
          <span className="absolute inset-0 flex rotate-[4deg] flex-col overflow-hidden rounded-[22px] bg-white text-start shadow-[0_13px_33px_rgba(17,69,122,0.25)]">
            {cover ? <img src={cover} alt={main.name || 'עמוד הפתיחה של הקטלוג'} className="h-full w-full object-cover object-top" /> : (
              <>
                <span className="relative h-[280px] bg-[var(--ds-surface-blue)]">
                  <Logo className="absolute left-1/2 top-1/2 !h-28 !w-28 -translate-x-1/2 -translate-y-1/2" />
                </span>
                <span className="flex flex-1 flex-col justify-center gap-1.5 bg-[var(--ds-blue)] px-6 text-white">
                  <span className="h-1 w-9 rounded-full bg-[var(--ds-yellow)]" />
                  <b className="text-[24px] font-black leading-tight lg:text-[28px]">{main.name || 'הקטלוג המלא'}</b>
                  <span className="text-[14px] text-white/70">{p.name}</span>
                </span>
              </>
            )}
          </span>
          <span className="absolute -bottom-7 -right-5 flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white bg-[var(--ds-green)] text-white shadow-[var(--ds-shadow-raised)]"><Download className="h-7 w-7" /></span>
          <Sparkle className="absolute -left-8 top-10 h-6 w-6 text-[var(--ds-yellow)]" />
        </button>
      </div>
    </Section>
  );
}

// ---------- "מה אומרים עלינו" ----------

function useDist(ratings) {
  const n = ratings.length || 1;
  return [5, 4, 3, 2, 1].map((s) => [s, Math.round((ratings.filter((r) => r === s).length / n) * 100)]);
}

function ReviewCardT({ name, rating, text, meta, verified, big }) {
  const initials = (name || '').split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <div className={cn('flex flex-col gap-3 bg-white', HAIR, big ? cn('rounded-[25px] px-6 py-[22px]', SOFT_SHADOW) : cn('rounded-[23px] p-[23px]', A_SHADOW))}>
      <div className="flex items-center justify-between">
        <Stars value={rating} className="text-[15px]" />
        {verified && <span className={cn('rounded-full bg-[rgba(79,191,38,0.14)] text-[var(--ds-green-text)]', big ? 'px-2.5 py-1 text-[12px] font-medium' : 'px-2 py-0.5 text-[11px]')}>{big ? '✓ מאומת' : 'מאומת'}</span>}
      </div>
      <p className={cn('flex-1 leading-[1.4]', BLUE, big ? 'text-[15px]' : 'text-[14px]')}>״{text}״</p>
      <div className="flex items-center gap-3">
        <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface-blue)] font-bold', BLUE, big ? 'h-12 w-12 text-[14px]' : 'h-9 w-9 text-[12px]')}>{initials}</span>
        <div>
          <p className={cn(BLUE, big ? 'text-[16px] font-semibold' : 'text-[13px]')}>{name}</p>
          {meta && <p className={cn('text-[12px]', big ? 'text-[#737373]' : MUTED)}>{meta}</p>}
        </div>
      </div>
    </div>
  );
}

export function ReviewsSection() {
  const p = usePage();
  const [all, setAll] = useState(false);
  const { avg, count } = useRating();
  const dist = useDist(p.ratings);
  const big = p.template === 'service_b' || p.template === 'products_b';
  const bg = big ? 'bg-[#f5f8fb]' : 'bg-[rgba(17,69,122,0.04)]';
  if (!p.reviews.length) {
    // no reviews yet: only an invite to write the first one
    return (
      <Section id="reviews" className={bg}>
        <div className="flex flex-col items-center gap-4 text-center">
          <img src="/ds/benefits/review.svg" alt="" className="h-20 w-20" />
          <h2 className={cn('text-[30px] font-black', BLUE)}>היו הראשונים להמליץ על {p.name}</h2>
          <Button onClick={p.writeReview}>כתבו המלצה</Button>
        </div>
      </Section>
    );
  }
  const shown = all ? p.reviews : p.reviews.slice(0, 3);
  const more = p.reviews.length > 3 && !all;
  const head = <Head title="מה אומרים עלינו" link={more ? 'לכל ההמלצות' : null} linkStyle={big ? 'muted' : 'ink'} onLink={() => setAll(true)} className={big ? 'mb-9' : 'mb-6'} />;
  const bars = (w) => (
    <ul className="flex flex-col gap-1.5">
      {dist.map(([s, pct]) => (
        <li key={s} className={cn('flex items-center gap-2 text-[12px]', big ? 'text-[#737373]' : BLUE)}>
          <span className="w-7 shrink-0">{s} ★</span>
          <span className={cn('overflow-hidden rounded-full', big ? 'h-2 flex-1 bg-[rgba(17,69,122,0.08)]' : 'h-[7px] bg-[rgba(17,69,122,0.1)]')} style={w ? { width: w } : undefined}>
            <span className="block h-full rounded-full bg-[var(--ds-yellow)]" style={{ width: `${pct}%` }} />
          </span>
          <span className="w-9 shrink-0 text-start">{pct}%</span>
        </li>
      ))}
    </ul>
  );

  if (big) {
    return (
      <Section id="reviews" className={cn(bg, 'lg:!py-24')}>
        {head}
        <div className="grid gap-6 lg:grid-cols-[repeat(3,1fr)_380px]">
          {shown.map((r) => <ReviewCardT key={r.id} {...r} big />)}
          <div className={cn('flex flex-col gap-[15px] rounded-[25px] bg-white p-7 lg:col-start-4 lg:row-start-1', HAIR, SOFT_SHADOW)}>
            <div className="flex items-end gap-3">
              <span className={cn('text-[64px] font-black leading-none', BLUE)}>{avg.toFixed(1)}</span>
              <div>
                <Stars value={avg} className="text-[18px]" />
                <p className="text-[13px] text-[#737373]">{count} המלצות מאומתות</p>
              </div>
            </div>
            {bars()}
            <Button onClick={p.writeReview} className="w-full text-[15px] font-semibold">כתבו המלצה</Button>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <Section id="reviews" className={cn(bg, 'lg:!py-[60px]')}>
      {head}
      <div className={cn('mb-5 grid items-center gap-6 rounded-[23px] bg-white px-7 py-[26px] md:grid-cols-[auto_1fr_auto] lg:px-[33px]', HAIR, A_SHADOW)}>
        <div className="flex flex-col items-start gap-1">
          <span className={cn('text-[43px] font-black leading-none', BLUE)}>{avg.toFixed(1)}</span>
          <Stars value={avg} className="text-[15px]" />
          <span className={cn('text-[12px]', MUTED)}>{count} המלצות מאומתות</span>
        </div>
        <div className="justify-self-center">{bars(215)}</div>
        <div className="flex flex-col items-center gap-1.5">
          <Button onClick={p.writeReview}>כתבו המלצה</Button>
          <span className={cn('text-[11px]', MUTED)}>רק לקוחות מאומתים</span>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {shown.map((r) => <ReviewCardT key={r.id} {...r} />)}
      </div>
    </Section>
  );
}

// ---------- products ----------

const KIND_LABEL = { product: 'מוצרים', service: 'שירותים', package: 'חבילות' };
const KIND_ORDER = ['package', 'service', 'product'];

function useProductTabs(products, limit) {
  const kinds = KIND_ORDER.filter((k) => products.some((x) => (x.kind || 'product') === k));
  const hasFeatured = products.some((x) => x.is_featured || x.badge);
  const [tab, setTab] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const full = tab === 'all' ? products : tab === 'featured' ? products.filter((x) => x.is_featured || x.badge) : products.filter((x) => (x.kind || 'product') === tab);
  const tabs = kinds.length > 1 || hasFeatured ? [['all', 'הכול'], ...(kinds.length > 1 ? kinds.map((k) => [k, KIND_LABEL[k]]) : []), ...(hasFeatured ? [['featured', 'הכי מבוקש']] : [])] : [];
  const list = limit && !expanded ? full.slice(0, limit) : full;
  // "לכל המוצרים": back to every product, all of them
  const showAll = () => { setTab('all'); setExpanded(true); };
  const canShowAll = tab !== 'all' || (limit && !expanded && products.length > limit);
  return { tab, setTab, list, tabs, showAll, canShowAll };
}

function ProductTabs({ tabs, tab, setTab, big }) {
  if (!tabs.length) return null;
  return (
    // one row on mobile too: scrolls sideways instead of wrapping into a second line
    <div className="-mx-4 mb-8 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {tabs.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}
          className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-full transition-colors', big ? 'h-10 px-[18px] text-[14px]' : 'h-9 px-4 text-[13px]', tab === k ? 'bg-[var(--ds-blue)] text-white' : 'border border-[#c7c7c7] bg-white text-black hover:border-[var(--ds-blue)]')}>
          {l}
        </button>
      ))}
    </div>
  );
}

function ProductBadge({ children, className }) {
  if (!children) return null;
  const isNew = children === 'חדש';
  return <span className={cn('absolute left-5 top-4 rounded-full px-[18px] py-1.5 text-[12px] font-semibold', isNew ? 'bg-[rgba(79,191,38,0.14)] text-[#2e8a14]' : 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]', className)}>{children}</span>;
}

// Products A: grid of regular cards (sticky contact column is page-level, see StickyColumn)
export function ProductsGrid() {
  const p = usePage();
  const t = useProductTabs(p.products, 8);
  if (!p.products.length) return null;
  const want = (x) => (p.acceptsContact ? () => p.goToContact(`מעוניין/ת ב: ${x.name}`) : undefined);
  return (
    <Section id="products" className="lg:!py-[72px]">
      <Head title="מה אפשר להזמין מאיתנו" subtitle="כל פריט הוא נקודת פנייה בפני עצמה — לחיצה פותחת טופס עם הפריט כבר מסומן" link={t.canShowAll ? 'לכל המוצרים' : null} onLink={t.showAll} className="mb-6 [&_button]:font-semibold [&_button]:text-[var(--ds-blue)]" />
      <ProductTabs {...t} big />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {t.list.map((x) => (
          <div key={x.id} className={cn('group flex flex-col overflow-hidden rounded-[24px] bg-white', SOFT_SHADOW, x.is_featured ? 'border-2 border-[var(--ds-blue)]' : HAIR)}>
            <div className="relative">
              <Img src={x.image_url} alt={x.name} className="h-[190px] w-full" />
              <ProductBadge>{x.badge}</ProductBadge>
            </div>
            <div className="flex flex-1 flex-col gap-2.5 p-[22px]">
              <h3 className={cn('text-[19px] font-black leading-tight', BLUE)}>{x.name}</h3>
              {x.description && <p className={cn('text-[14px] leading-[1.5]', MUTED)}>{x.description}</p>}
              <div className="mt-auto pt-1"><Price price={x.price} was={x.compare_at_price} /></div>
              {want(x) && <button type="button" onClick={want(x)} className={cn('w-full rounded-full border border-[rgba(17,69,122,0.35)] bg-white py-[13px] text-[15px] hover:border-[var(--ds-blue)]', BLUE)}>אשמח לשמוע</button>}
            </div>
          </div>
        ))}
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
  const nis = (v) => `₪${Number(v).toLocaleString('he-IL')}`;
  return (
    <Section id="products" className="lg:!pb-24 lg:!pt-10">
      <Head title="מה אפשר להזמין מאיתנו" subtitle="כל פריט הוא נקודת פנייה — לחיצה פותחת טופס עם הפריט כבר מסומן" link={t.canShowAll ? 'לכל המוצרים' : null} onLink={t.showAll} className="mb-9" />
      <ProductTabs {...t} />
      <div className={cn('grid gap-6', featured && 'lg:grid-cols-[440px_1fr]')}>
        {rest.length > 0 && (
          <div className={cn('grid content-start gap-5 md:grid-cols-2', featured && 'lg:col-start-2 lg:row-start-1')}>
            {rest.map((x) => (
              <div key={x.id} className="group grid min-w-0 grid-cols-[96px_1fr] items-start gap-x-4 gap-y-3 rounded-[20px] border border-[rgba(17,69,122,0.15)] bg-white p-4 sm:flex sm:items-center sm:gap-[18px] sm:pe-[18px]">
                <Img src={x.image_url} alt={x.name} className="h-24 w-24 shrink-0 rounded-[14px] sm:h-[110px] sm:w-[110px]" />
                <div className="min-w-0 flex-1">
                  {x.badge && <span className={cn(TAG, 'mb-1')}>{x.badge}</span>}
                  <h3 className={cn('text-[18px] font-semibold', BLUE)}>{x.name}</h3>
                  {x.description && <p className="mt-1 line-clamp-2 text-[13px] font-light leading-[1.5] text-black">{x.description}</p>}
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 border-t border-[rgba(17,69,122,0.1)] pt-3 sm:shrink-0 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <Price price={x.price} was={x.compare_at_price} className="[&>span:first-child]:text-[22px]" />
                  {want(x) && <button type="button" onClick={want(x)} className={cn('rounded-[8px] bg-[rgba(17,69,122,0.06)] px-3.5 py-2 text-[13px] font-semibold hover:bg-[rgba(17,69,122,0.12)]', BLUE)}>+ הוספה</button>}
                </div>
              </div>
            ))}
          </div>
        )}
        {featured && (
          <div className={cn('group flex flex-col overflow-hidden rounded-[25px] bg-[var(--ds-blue)] lg:col-start-1 lg:row-start-1', SOFT_SHADOW)}>
            <div className="relative">
              <Img src={featured.image_url} alt={featured.name} className="h-[230px] w-full" />
              {featured.badge && <span className={cn(TAG, 'absolute left-[18px] top-[21px]')}>{featured.badge}</span>}
            </div>
            <div className="flex flex-1 flex-col gap-3 px-[30px] pb-7 pt-[26px]">
              <h3 className="text-[28px] font-black leading-tight text-white">{featured.name}</h3>
              {featured.description && <p className="text-[14px] leading-[1.55] text-white/75">{featured.description}</p>}
              <div className="mt-auto flex items-baseline gap-2">
                {featured.price == null
                  ? <span className="text-[30px] font-black text-[var(--ds-yellow)]">לפי הצעה</span>
                  : <span className="text-[44px] font-black leading-none text-[var(--ds-yellow)]">{nis(featured.price)}</span>}
                {featured.compare_at_price != null && <span className="text-[14px] text-white/55">במקום {nis(featured.compare_at_price)}</span>}
              </div>
              {want(featured) && <Button variant="yellow" size="lg" className="w-full font-bold" arrow onClick={want(featured)}>אשמח לשמוע</Button>}
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}

// Products A side column (409:492 "עמודה דביקה · פרטי קשר")
export function StickyContact() {
  const p = usePage();
  const { avg, count } = useRating();
  const dir = p.addresses[0] && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.addresses[0])}`;
  return (
    <div className={cn('flex flex-col gap-3.5 rounded-[24px] bg-white px-[22px] py-6', HAIR, SOFT_SHADOW)}>
      <div className="flex flex-col items-center gap-2 text-center">
        <Logo size="sm" />
        <b className={cn('text-[20px] font-black leading-tight', BLUE)}>{p.name}</b>
        {count > 0 && <span className={cn('text-[13px]', MUTED)}>★ {avg.toFixed(1)} · {count} המלצות</span>}
        {p.openStatus && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(79,191,38,0.12)] px-3 py-1 text-[12px] text-[#2e8a14]">
            <span className={cn('h-2 w-2 rounded-full', p.openStatus === 'open' ? 'bg-[var(--ds-green)]' : 'bg-[var(--ds-danger)]')} aria-hidden />
            {p.openStatus === 'open' ? 'פתוח עכשיו' : 'סגור עכשיו'}{p.todayHours && ` · עד ${p.todayHours.split('–').pop().trim()}`}
          </span>
        )}
      </div>
      <CallButton icon={false} label="חיוג" className="w-full py-[13px] text-[15px] font-semibold" />
      <WhatsAppButton icon={false} className="w-full py-[13px] text-[15px] font-normal" />
      <LeadButton variant="yellow" arrow={false} className="w-full py-[13px] text-[15px] font-semibold" />
      {(p.hours.length > 0 || p.addresses[0]) && <div className="h-px bg-[rgba(17,69,122,0.12)]" />}
      {p.hours.length > 0 && (
        <div>
          <p className={cn('text-[12px]', MUTED)}>שעות פעילות</p>
          {p.hours.filter((h) => !h.closed).map((h) => <p key={h.label} className={cn('text-[15px]', BLUE)}>{h.label} {h.text}</p>)}
        </div>
      )}
      {p.addresses[0] && (
        <div>
          <p className={cn('text-[12px]', MUTED)}>כתובת</p>
          <p className={cn('text-[15px]', BLUE)}>{p.addresses[0]}</p>
        </div>
      )}
      {dir && (
        <a href={dir} target="_blank" rel="noopener noreferrer" aria-label="ניווט לעסק" className="relative flex h-[130px] items-center justify-center overflow-hidden rounded-[16px] bg-[var(--ds-blue)] [background-image:linear-gradient(rgba(255,255,255,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:22px_22px]">
          <span className="absolute left-[-10%] top-[45%] h-2 w-[120%] -rotate-12 bg-white/15" aria-hidden />
          <MapPin className="relative h-9 w-9 fill-[var(--ds-yellow)] text-[var(--ds-blue)]" />
        </a>
      )}
    </div>
  );
}

// Products A: everything below the hero shares one sticky contact column on the left
export function StickyColumn({ children }) {
  return (
    <InsetContext.Provider value>
      <div className="relative">
        {children}
        <div className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="mx-auto h-full w-full max-w-[1488px] px-6">
            <div className="ml-0 mr-auto h-full w-[260px] pb-14 pt-[72px]">
              <div className="pointer-events-auto sticky top-[150px]"><StickyContact /></div>
            </div>
          </div>
        </div>
      </div>
    </InsetContext.Provider>
  );
}

// ---------- contact ----------

// same UTM tags the classic page added to the business website link
function websiteHref(url) {
  try {
    const u = new URL(/^https?:\/\//.test(url) ? url : `https://${url}`);
    u.searchParams.set('utm_source', 'pirsum-hamonim');
    u.searchParams.set('utm_medium', 'referral');
    u.searchParams.set('utm_campaign', 'business-listing');
    return u.toString();
  } catch (_) {
    return url;
  }
}

function hoursLine(p) {
  const h = p.hours.find((x) => !x.closed);
  return h ? `${h.label} ${h.text}` : null;
}

function telLink(p, n) {
  return <a href={`tel:${n}`} dir="ltr" onClick={() => trackEvent(p.id, 'phone_call')} className="hover:underline">{n}</a>;
}

function waLink(p) {
  return <a href={whatsappHref(p.whatsapp.number)} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:underline" onClick={() => trackEvent(p.id, 'whatsapp_click')}>{p.whatsapp.number}</a>;
}

const SUBJECTS = ['שאלה כללית', 'הצעת מחיר', 'תיאום פגישה', 'אחר'];

// variant: card (service A) | dark (service B / products A, on the blue panel) | compact (products B)
export function LeadForm({ variant = 'card' }) {
  const p = usePage();
  const [f, setF] = useState({ name: '', phone: '', email: '', subject: '', message: '', consent: false, privacy: false });
  const [state, setState] = useState('idle');
  useEffect(() => { if (p.presetSubject) setF((x) => ({ ...x, subject: p.presetSubject })); }, [p.presetSubject]);
  if (!p.acceptsContact) return null;
  const dark = variant === 'dark';
  const compact = variant === 'compact';
  const input = cn('w-full px-3 text-[15px] outline-none',
    dark ? 'h-11 rounded-none border-b border-white/35 bg-transparent px-0 text-white placeholder:text-white/50 focus:border-white'
      : cn('rounded-[10px] bg-[var(--ds-surface-blue)] text-[var(--ds-ink)] placeholder:text-[var(--ds-ink-muted)] focus:ring-2 focus:ring-[var(--ds-blue)]/30', compact ? 'h-[50px]' : 'h-11'));
  const label = cn(dark ? 'text-[12px] text-white/70' : compact ? cn('text-[13px] font-medium', BLUE) : cn('text-[12px]', BLUE));
  const field = (l, el) => <label className="flex flex-col gap-1.5"><span className={label}>{l}</span>{el}</label>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.privacy) return;
    setState('sending');
    try {
      if (!p.demo) await submitLead(p, f);
      setState('sent');
    } catch (_) {
      setState('error');
    }
  };
  if (state === 'sent') return <div className={cn('rounded-[var(--ds-r-lg)] p-8 text-center', dark && 'text-white')}><p className="text-[22px] font-black">הפנייה נשלחה ✓</p><p className="mt-2 text-[15px] opacity-80">{p.name} יחזרו אליכם בהקדם.</p></div>;
  const subjects = p.presetSubject && !SUBJECTS.includes(p.presetSubject) ? [p.presetSubject, ...SUBJECTS] : SUBJECTS;
  const sending = state === 'sending';
  return (
    <form onSubmit={submit} className={cn('flex flex-col gap-4', dark && 'text-white')}>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('שם מלא', <input required className={input} value={f.name} onChange={set('name')} placeholder="שם מלא" />)}
        {field('טלפון', <input className={input} value={f.phone} onChange={set('phone')} placeholder="050-0000000" dir="ltr" inputMode="tel" />)}
        {field('אימייל', <input required type="email" className={input} value={f.email} onChange={set('email')} placeholder="mail@example.com" dir="ltr" />)}
        {!compact && field('נושא הפנייה', (
          <select className={cn(input, dark && '[&>option]:text-[var(--ds-ink)]')} value={f.subject} onChange={set('subject')}>
            <option value="">בחירה…</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
        ))}
        {/* the short form has no subject list: show the product the visitor picked ("הוספה") so it's visible and editable */}
        {compact && f.subject && field('המוצר שבחרתם', (
          <div className="relative">
            <input className={cn(input, 'pe-10')} value={f.subject.replace(/^מעוניין\/ת ב: /, '')} onChange={(e) => setF({ ...f, subject: e.target.value ? `מעוניין/ת ב: ${e.target.value}` : '' })} />
            <button type="button" onClick={() => setF({ ...f, subject: '' })} aria-label="הסרת המוצר" className={cn('absolute left-3 top-1/2 -translate-y-1/2 text-[18px] leading-none opacity-60 hover:opacity-100', BLUE)}>×</button>
          </div>
        ))}
      </div>
      {field(compact ? 'הודעה (לא חובה)' : 'ההודעה שלכם', <textarea className={cn(input, 'h-24 py-2')} value={f.message} onChange={set('message')} />)}
      {!compact && <label className={cn('flex items-center gap-2 text-[13px]', !dark && BLUE)}><input type="checkbox" checked={f.consent} onChange={set('consent')} className="h-4 w-4 accent-[var(--ds-green)]" />אני מאשר/ת קבלת עדכונים ומבצעים מהעסק</label>}
      <label className={cn('flex items-start gap-2 text-[13px] leading-relaxed', !dark && BLUE)}>
        <input type="checkbox" required checked={f.privacy} onChange={set('privacy')} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--ds-green)]" />
        <span>קראתי ואני מסכים/ה ל<Link to="/PrivacyPolicy" target="_blank" className="underline underline-offset-2">מדיניות הפרטיות</Link>, והפרטים ישמשו להעברת הפנייה לבעל העסק בלבד.</span>
      </label>
      {state === 'error' && <p className="text-[13px] text-[var(--ds-danger)]">אירעה שגיאה בשליחה, נסו שוב.</p>}
      {dark ? (
        <div className="flex flex-col gap-3">
          <button type="submit" disabled={sending || !f.privacy} className={cn('flex h-[46px] w-full items-center justify-between rounded-[12px] bg-white pe-1.5 ps-5 text-[15px] disabled:opacity-60', BLUE)}>
            {sending ? 'שולח…' : 'שליחת הפנייה'}
            <span className="flex h-[33px] w-[33px] items-center justify-center rounded-full bg-[var(--ds-blue)] text-white"><ArrowLeft className="h-4 w-4" /></span>
          </button>
          {(p.whatsapp || p.phones[0]) && (
            <div className="grid grid-cols-2 gap-3">
              {p.whatsapp ? <WhatsAppButton icon={false} className="h-[43px] rounded-[12px] text-[14px] font-normal" /> : <span />}
              <CallButton variant="ghost" icon={false} label="שיחה מיידית" className="h-[43px] rounded-[12px] border border-white/40 text-[14px] font-normal text-white hover:bg-white/10" />
            </div>
          )}
        </div>
      ) : compact ? (
        <Button type="submit" size="lg" disabled={sending || !f.privacy} arrow className="self-start px-12 text-[15px]">{sending ? 'שולח…' : 'שליחה'}</Button>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={sending || !f.privacy} className="px-8">{sending ? 'שולח…' : 'שליחת הפנייה'}</Button>
          <CallButton variant="outline" icon={false} label="שיחה מיידית" />
          <WhatsAppButton icon={false} />
        </div>
      )}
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
  const inset = useContext(InsetContext);
  const hl = hoursLine(p);
  const item = (l, v, extra) => v && (
    <div className="border-t border-[rgba(17,69,122,0.14)] pt-[13px]">
      <p className={cn('text-[13px]', MUTED)}>{l}</p>
      <div className={cn('flex items-center gap-2 text-[17px] [overflow-wrap:anywhere]', BLUE)}>{v}{extra}</div>
    </div>
  );
  const dir = p.addresses[0] && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.addresses[0])}`;
  return (
    <section id="contact" className="relative overflow-hidden pt-14 lg:pt-20">
      <div className={cn('mx-auto grid max-w-[1488px] gap-10 px-4 pb-14 lg:px-6', p.acceptsContact && 'lg:grid-cols-[547px_1fr]', inset && 'lg:pl-[332px]')}>
        <div className="flex flex-col gap-6">
          <Logo size="sm" className="h-14 w-14" />
          <h2 className={cn('text-[44px] font-black leading-[1.2] lg:text-[70px]', BLUE)}>נשמח לחזור אליכם</h2>
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {item(p.phones.length > 1 ? 'טלפונים' : 'טלפון', p.phones.length > 0 && <span className="flex flex-col">{p.phones.map((x) => <span key={x.number}>{telLink(p, x.number)}</span>)}</span>)}
            {item('וואטסאפ', p.whatsapp && waLink(p))}
            {item('אימייל', p.email && <a href={`mailto:${p.email}`} className="break-all hover:underline">{p.email}</a>)}
            {item('כתובת', p.addresses[0])}
            {item('אזור שירות', p.serviceArea)}
            {item('שעות פעילות', hl, p.openStatus === 'open' && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--ds-green)]" aria-hidden />)}
            {item('אתר', p.website && <a href={websiteHref(p.website)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(p.id, 'website_click')} className="break-all hover:underline" dir="ltr">{p.website.replace(/^https?:\/\//, '')}</a>)}
          </div>
        </div>
        {p.acceptsContact && (
          <div className="relative z-10 rounded-[26px] bg-[var(--ds-blue)] p-7 text-white shadow-[0_20px_40px_rgba(17,69,122,0.25)] lg:order-first">
            <h3 className="mb-5 text-[20px] font-extrabold text-white">השאירו פרטים ונחזור אליכם</h3>
            <LeadForm variant="dark" />
          </div>
        )}
      </div>
      {p.addresses[0] && (
        <div className="relative">
          <MapPanel className="h-[240px] lg:h-[300px]" />
          <a href={dir} target="_blank" rel="noopener noreferrer" className={cn('absolute bottom-5 right-5 rounded-[16px] bg-white px-4 py-2 text-[13px]', BLUE, SOFT_SHADOW)}>ניווט בלחיצה</a>
        </div>
      )}
    </section>
  );
}

// Service A: form card + blue details card with map
export function ContactCards() {
  const p = usePage();
  const row = (l, v) => v && (
    <div className="flex items-start justify-between gap-4 border-t border-white/[0.14] pt-2 text-[14px]">
      <span className="shrink-0 text-white/65">{l}</span>
      <span className="text-start text-white [overflow-wrap:anywhere]">{v}</span>
    </div>
  );
  return (
    <Section id="contact" className="lg:!py-[60px]">
      <Head title="נשמח לחזור אליכם" className="mb-6" />
      <div className={cn('grid gap-6', p.acceptsContact && 'lg:grid-cols-[1fr_431px]')}>
        <div className="flex flex-col gap-[15px] rounded-[23px] bg-[var(--ds-blue)] p-7 text-white">
          <div className="flex items-center gap-3">
            <Logo size="sm" className="h-14 w-14" />
            <h3 className="text-[20px] font-black text-white">פרטי קשר</h3>
          </div>
          {p.addresses.map((a, i) => <React.Fragment key={`${a}-${i}`}>{row(p.addresses.length > 1 ? `כתובת ${i + 1}` : 'כתובת', <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(a)}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{a}</a>)}</React.Fragment>)}
          {row(p.phones.length > 1 ? 'טלפונים' : 'טלפון', p.phones.length > 0 && <span className="flex flex-col">{p.phones.map((x) => <span key={x.number}>{telLink(p, x.number)}</span>)}</span>)}
          {row('וואטסאפ', p.whatsapp && waLink(p))}
          {row('אימייל', p.email && <a href={`mailto:${p.email}`} className="break-all hover:underline">{p.email}</a>)}
          {row('אזור שירות', p.serviceArea)}
          {row('אתר', p.website && <a href={websiteHref(p.website)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(p.id, 'website_click')} className="break-all hover:underline" dir="ltr">{p.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>)}
          {p.hours.length > 0 && (
            <div className="border-t border-white/[0.14] pt-2 text-[13px]">
              <p className="mb-1 text-white/65">שעות פעילות</p>
              {p.hours.map((h) => <div key={h.label} className={cn('flex justify-between', h.closed && 'opacity-60')}><span>{h.label}</span><span>{h.text}</span></div>)}
            </div>
          )}
          {p.addresses[0] && (
            <div className="relative">
              <MapPanel className="h-[182px] rounded-[16px] bg-white/[0.08]" />
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.addresses[0])}`} target="_blank" rel="noopener noreferrer" className={cn('absolute bottom-3 right-3 rounded-[16px] bg-white px-4 py-2 text-[13px]', BLUE, SOFT_SHADOW)}>ניווט בלחיצה</a>
            </div>
          )}
        </div>
        {p.acceptsContact && (
          <div className={cn('rounded-[23px] bg-white p-7 lg:order-first lg:p-[33px]', HAIR, A_SHADOW)}>
            <h3 className={cn('mb-6 text-[20px] font-black', BLUE)}>השאירו פרטים ונחזור אליכם</h3>
            <LeadForm />
          </div>
        )}
      </div>
    </Section>
  );
}

// Products B ("נשמח לחזור אליכם"): one card — short form on the right, blue details on the left (her call, 19.11.2026)
export function ContactCompact() {
  const p = usePage();
  const hl = hoursLine(p);
  const item = (Icon, l, v) => v && (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ds-yellow)]" />
      <div className="min-w-0">
        <p className="text-[12px] text-white/60">{l}</p>
        <div className="text-[16px] font-medium text-white [overflow-wrap:anywhere]">{v}</div>
      </div>
    </div>
  );
  return (
    <Section id="contact">
      <div className={cn('grid overflow-hidden rounded-[32px] border border-[rgba(17,69,122,0.15)] bg-white', SOFT_SHADOW, p.acceptsContact && 'lg:grid-cols-[1fr_650px]')}>
        <div className="flex flex-col gap-7 bg-[var(--ds-blue)] p-8 text-white lg:p-12">
          <Logo size="sm" className="h-16 w-16" />
          <h2 className="text-[36px] font-black leading-[1.18] text-white lg:text-[44px]">נשמח לחזור אליכם</h2>
          {/* one grid for all details, so the icons line up in columns whatever is filled */}
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {item(Phone, 'טלפון', p.phones[0] && telLink(p, p.phones[0].number))}
            {item(MessageCircle, 'וואטסאפ', p.whatsapp && waLink(p))}
            {item(Mail, 'אימייל', p.email && <a href={`mailto:${p.email}`} className="break-all hover:underline">{p.email}</a>)}
            {item(MapPin, 'כתובת', p.addresses[0])}
            {item(Clock, 'שעות פעילות', hl)}
          </div>
        </div>
        {p.acceptsContact && (
          <div className="p-8 lg:order-first lg:px-14 lg:py-[52px]">
            <h3 className={cn('mb-6 text-[26px] font-black', BLUE)}>השאירו פרטים ונחזור אליכם</h3>
            <LeadForm variant="compact" />
          </div>
        )}
      </div>
    </Section>
  );
}
