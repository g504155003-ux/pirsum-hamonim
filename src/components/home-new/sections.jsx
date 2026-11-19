import React, { useEffect, useMemo, useRef, useState } from 'react';
import { categoryIconFor } from '@/lib/categoryIcons';
import BusinessLikeButton from '@/components/BusinessLikeButton';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, Eye, Clock, ChevronLeft, ChevronRight, Mail, LayoutTemplate, BellRing, X, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { getIconByKey } from '@/lib/iconMap';
import { Button, Badge, Chip, Card, Price, SectionHead, Highlight, Smile, Dot } from '@/components/ds';
import Select from '@/components/ds/Select';

const slug = (name) => encodeURIComponent((name || '').trim().replace(/\s+/g, '-'));
const shortDate = (iso) => { const d = new Date(iso); return isNaN(d) ? null : `${d.getDate()}.${d.getMonth() + 1}`; };

export function Shell({ id, tone, children, className }) {
  return (
    <section id={id} className={cn('py-14 lg:py-20', tone === 'cream' && 'bg-[var(--ds-surface-cream)]', className)}>
      <div className="home-inner mx-auto w-full max-w-[1240px] px-4 lg:px-6">{children}</div>
    </section>
  );
}

function Thumb({ src, className }) {
  // the image grows a little inside its frame when the card (.group) is hovered
  return src
    ? <div className={cn('ds-zoom-frame overflow-hidden', className)}><img src={src} alt="" loading="lazy" className="ds-zoom-img h-full w-full object-cover" /></div>
    : <div className={cn('bg-[var(--ds-surface-blue)]', className)} aria-hidden />;
}

// ---------- hero: title, the bag with the search, category chips, "טרי מהשבוע" ----------

export function HomeHero({ feed }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  // the cream opening fills the rest of the first screen (below the site header)
  const heroRef = useRef(null);
  const [minH, setMinH] = useState(null);
  useEffect(() => {
    const fit = () => {
      const el = heroRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      setMinH(Math.max(window.innerHeight - top, 560));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (city) p.set('city', city);
    if (category) p.set('category', category);
    navigate(`/Search?${p.toString()}`);
  };
  return (
    <section ref={heroRef} style={minH ? { minHeight: minH } : undefined} className="flex flex-col bg-[var(--ds-surface-cream)] pb-8 pt-10 lg:pt-14">
      <div className="home-inner mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-4 lg:px-6">
        <h1 className="text-center text-[40px] font-black leading-tight lg:text-[64px]">
          <span className="whitespace-nowrap text-[var(--ds-ink)]">מה חדש?</span> <span className="whitespace-nowrap text-[var(--ds-yellow)] [text-shadow:0_2px_0_rgba(17,69,122,.08)]">יש חדש!</span>
        </h1>
        <Smile className="relative z-10 mx-auto -mb-[42px] mt-1 w-[180px] lg:-mb-[60px] lg:w-[260px]" />
        {/* same height as when the category chips sat under the search, with the search centered vertically */}
        <div className="relative px-4 py-[68px] md:py-[88px] lg:px-10 lg:py-24">
          {/* the bag: rounded yellow trapezoid, wide at the top and narrower at the bottom (Figma 333:331) */}
          <div aria-hidden className="absolute inset-0 origin-top rounded-[48px] bg-[var(--ds-yellow)] shadow-[var(--ds-shadow-raised)] [transform:perspective(1100px)_rotateX(7deg)]" />
          <div className="relative">
          <form onSubmit={submit} className="mx-auto grid max-w-[1000px] items-center gap-2 rounded-[var(--ds-r-lg)] bg-white p-3 shadow-[var(--ds-shadow-card)] md:grid-cols-[1.6fr_1fr_1fr_auto]">
            <label className="flex flex-col px-3">
              <span className="ds-xs text-[var(--ds-ink-muted)]">מה מחפשים?</span>
              <span className="flex items-center gap-2">
                <Search className="h-4 w-4 shrink-0 text-[var(--ds-ink-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="עסק, מוצר, שירות — או פשוט תארו את הצורך…" className="h-11 w-full min-w-0 bg-transparent text-[15px] outline-none" />
              </span>
            </label>
            {/* both fields render right away (their lists fill in when the data arrives), so the grid never shifts */}
            <div className="flex flex-col border-[var(--ds-border-soft)] px-3 md:border-s">
              <span className="ds-xs text-[var(--ds-ink-muted)]">אזור</span>
              <Select value={city} onChange={setCity} options={feed.cities} allLabel="כל האזורים" searchPlaceholder="חיפוש עיר או אזור…" />
            </div>
            <div className="flex flex-col border-[var(--ds-border-soft)] px-3 md:border-s">
              <span className="ds-xs text-[var(--ds-ink-muted)]">תחום</span>
              <Select value={category} onChange={setCategory} options={feed.categories.map((c) => c.name)} allLabel="כל התחומים" searchPlaceholder="חיפוש תחום…" />
            </div>
            <Button type="submit" size="lg" pill={false} className="w-full md:w-auto"><Search className="h-4 w-4" />חיפוש</Button>
          </form>
          </div>
        </div>
        <div className="mt-auto"><FreshRow items={feed.fresh} /></div>
      </div>
    </section>
  );
}

function FreshRow({ items }) {
  if (!items.length) return null;
  // two copies side by side; .ds-marquee slides by one copy and loops (pauses on hover)
  const loop = [...items, ...items];
  return (
    <div className="mt-10">
      <h2 className="ds-h3 mb-4">טרי מהשבוע</h2>
      <div className="overflow-hidden [mask-image:linear-gradient(to_left,transparent,#000_4%,#000_96%,transparent)]">
        <div className="ds-marquee flex w-max gap-4 pb-2" style={{ animationDuration: `${Math.max(items.length * 6, 30)}s` }}>
          {loop.map((x, i) => (
            <Link key={`${x.key}-${i}`} to={x.url} aria-hidden={i >= items.length || undefined} tabIndex={i >= items.length ? -1 : undefined} className="flex w-[220px] shrink-0 items-start gap-3 rounded-[var(--ds-r-md)] border border-[var(--ds-border-soft)] bg-white p-3 hover:shadow-[var(--ds-shadow-card)]">
              <Thumb src={x.image} className="h-12 w-12 shrink-0 rounded-[var(--ds-r-sm)]" />
              <div className="min-w-0 flex-1">
                <Badge tone="yellow" className="mb-1">{x.tag}</Badge>
                <p className="ds-sm line-clamp-2 font-bold">{x.title}</p>
                {x.sub && <p className="ds-xs truncate text-[var(--ds-ink-muted)]">{x.sub}</p>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- מה חדש ----------

// Card per Figma 331:717 ("מה חדש"): 0.5px blue border, 25px radius, soft blue glow; logo (97px) on the image edge;
// SemiBold 22.5px title, Light 14.4px text, a hairline, then views + city chips. Category tag top-left, yellow-tinted.
// Default avatar silhouette (head + shoulders) for a business without a logo
function EmptyProfile() {
  return (
    <svg viewBox="0 0 97 97" aria-hidden className="h-full w-full">
      <circle cx="48.5" cy="38" r="17" fill="#b9c8da" />
      <path d="M14 92c3-19 17-30 34.5-30S80 73 83 92z" fill="#b9c8da" />
    </svg>
  );
}

const FEED_CHIP = 'inline-flex h-6 items-center gap-1.5 rounded-full bg-[rgba(102,118,135,0.1)] px-2.5 text-[13.3px] text-[var(--ds-blue)]';
function BusinessFeedCard({ b }) {
  return (
    <Link to={b.url} className="group block h-full">
      <div className="flex h-full flex-col overflow-hidden rounded-[25px] border-[0.5px] border-[rgba(17,69,122,0.5)] bg-white shadow-[0_0_20px_rgba(17,69,122,0.15)] transition-shadow group-hover:shadow-[0_0_28px_rgba(17,69,122,0.26)]">
        <div className="relative">
          <Thumb src={b.image} className="aspect-[384/169] w-full" />
          {b.category && (
            <span className="absolute left-5 top-4 inline-flex h-6 items-center rounded-full border border-[var(--ds-yellow)] bg-[#fef3cd] px-2.5 text-[12.3px] text-[var(--ds-blue)]">{b.category}</span>
          )}
          {/* logo; without one — the field's icon, and only then an empty profile placeholder */}
          <div className="absolute -bottom-12 left-1/2 z-10 h-[97px] w-[97px] -translate-x-1/2 overflow-hidden rounded-full border-[3px] border-white bg-[var(--ds-surface-blue)] shadow-[0_4px_14px_rgba(17,69,122,0.25)]">
            {b.logo ? <img src={b.logo} alt="" className="h-full w-full object-cover" />
              : b.logoIcon ? <span className="flex h-full w-full items-center justify-center bg-[#fef3cd]"><img src={b.logoIcon} alt="" className="h-[64%] w-[64%]" /></span>
              : <EmptyProfile />}
          </div>
        </div>
        <div className="flex flex-1 flex-col px-5 pb-4 pt-[61px]">
          <h3 className="line-clamp-1 text-[22.5px] font-semibold leading-[1.4] text-[var(--ds-blue)]">{b.name}</h3>
          {b.description && <p className="mt-2 line-clamp-2 text-[14.4px] font-light leading-[1.4] text-black">{b.description}</p>}
          <div className="mt-auto pt-6">
              <div className="h-px bg-[rgba(17,69,122,0.13)]" />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {b.views > 0 && <span className={FEED_CHIP}><Eye className="h-4 w-4" />{b.views} צפיות</span>}
                {b.city && <span className={FEED_CHIP}><MapPin className="h-4 w-4" />{b.city}</span>}
                <BusinessLikeButton businessId={b.id} className="ms-auto" />
              </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

// Scope filters (Figma): "מה חדש בקהילה שלי" (the user's communities + interests from the personal area),
// "מה חדש בארץ" (everything), "קרוב אליי ▾" (a city — the user's home city by default).
const NATIONWIDE = 'ארצי';
const inCities = (x, cities) => x.cities?.includes(NATIONWIDE) || cities.some((c) => x.cities?.includes(c));
const inMyCommunity = (x, user) =>
  (x.communities || []).some((c) => (user.communities || []).includes(c)) || (user.interests || []).includes(x.mainCategory);

export function WhatsNew({ feed, user }) {
  const hasPrefs = !!user && ((user.communities || []).length > 0 || (user.interests || []).length > 0);
  const [scope, setScope] = useState(null); // community | country | near
  const [nearCities, setNearCities] = useState(null); // null = not touched yet → the user's home city
  const activeScope = scope || (hasPrefs ? 'community' : 'country');
  const cities = nearCities ?? (user?.home_city ? [user.home_city] : []);

  const pool = useMemo(() => {
    const deals = feed.deals.map((d) => ({ ...d.business, businessName: d.business.name, key: d.key, name: d.title, description: `${d.business.name}${d.business.city ? ' · ' + d.business.city : ''}`, image: d.image, category: d.badge, created: d.created }));
    const products = feed.products.map((p) => ({ ...p.business, businessName: p.business.name, key: `p${p.id}`, name: p.name, description: p.description || p.business.name, image: p.image_url || p.business.image, category: 'מוצר חדש', created: p.created_date }));
    const biz = feed.newest.map((b) => ({ ...b, key: `b${b.id}`, category: b.category || 'עסק חדש' }));
    // take turns — a new business, a deal, a product — so no single kind floods the feed
    const mixed = [];
    for (let i = 0; i < Math.max(biz.length, deals.length, products.length); i++) [biz[i], deals[i], products[i]].forEach((x) => x && mixed.push(x));
    return mixed;
  }, [feed]);

  const items = useMemo(() => {
    let list = pool;
    if (activeScope === 'community' && hasPrefs) list = pool.filter((x) => inMyCommunity(x, user));
    if (activeScope === 'near' && cities.length) list = pool.filter((x) => inCities(x, cities));
    return list.slice(0, 6);
  }, [pool, activeScope, hasPrefs, user, cities]);

  if (!pool.length) return null;

  const needPrefs = activeScope === 'community' && !hasPrefs;
  const needCity = activeScope === 'near' && !cities.length;
  const setCities = (list) => { setNearCities(list); setScope('near'); };
  const toPrefs = () => (user ? (window.location.href = createPageUrl('Dashboard')) : base44.auth.redirectToLogin(createPageUrl('Dashboard')));

  return (
    <Shell id="whats-new">
      <SectionHead title="מה" highlight="חדש" link="/newest" linkLabel="לכל העסקים" className="mb-6" />
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <Chip active={activeScope === 'community'} onClick={() => setScope('community')}>מה חדש בקהילה שלי</Chip>
        <Chip active={activeScope === 'country'} onClick={() => setScope('country')}>מה חדש בארץ</Chip>
        <div onClickCapture={() => setScope('near')}>
          <Select
            multiple
            value={cities}
            onChange={setCities}
            options={feed.cities}
            placeholder="קרוב אליי"
            searchPlaceholder="חיפוש עיר…"
            triggerClassName={cn(
              'h-8 w-auto gap-1.5 rounded-full px-4 text-[13px] font-semibold',
              activeScope === 'near' ? 'bg-[var(--ds-blue)] text-white [&_svg]:text-white' : 'border border-[var(--ds-border-soft)] bg-white text-[var(--ds-blue)] hover:border-[var(--ds-blue)]'
            )}
          />
        </div>
        {/* the chosen cities as light tags after the field */}
        {cities.map((c) => (
          <span key={c} className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--ds-surface-blue)] pe-2 ps-3 text-[13px] font-semibold text-[var(--ds-blue)]">
            {c}
            <button type="button" aria-label={`הסרת ${c}`} onClick={() => setCities(cities.filter((x) => x !== c))} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-white"><X className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
      {needPrefs || needCity ? (
        <Card className="flex flex-col items-center gap-4 p-8 text-center md:flex-row md:justify-between md:text-start">
          <p className="ds-body font-semibold">
            {needPrefs ? 'סמנו באזור האישי לאילו קהילות אתם שייכים ומה מעניין אתכם — ונראה לכם כאן את מה שחדש אצלכם.' : 'בחרו עיר אחת או כמה מהרשימה ונראה לכם מה חדש קרוב אליכם.'}
          </p>
          {needPrefs && <Button type="button" onClick={toPrefs}>{user ? 'לסימון באזור האישי' : 'כניסה וסימון'}</Button>}
        </Card>
      ) : items.length ? (
        <div className="ds-swipe grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b) => <BusinessFeedCard key={b.key} b={b} />)}
        </div>
      ) : (
        <Card className="flex flex-col items-center gap-4 p-8 text-center md:flex-row md:justify-between md:text-start">
          <p className="ds-body font-semibold">{activeScope === 'near' ? `עדיין אין חדש ב${cities.join(', ')}.` : 'עדיין אין חדש בקהילה שלכם.'}</p>
          <Button type="button" variant="outline" onClick={() => setScope('country')}>לכל מה שחדש בארץ</Button>
        </Card>
      )}
    </Shell>
  );
}

// ---------- the 3-question bot ----------

// Inline copy of update-to-smile.svg (inline, so the animation starts when it mounts — an <img> shares one clock per URL).
// Classes prefixed "dts-" so they don't leak into the page.
const SMILE_CSS = `
.dts-eye{animation:dts-split 3.6s cubic-bezier(.5,0,.3,1) both, dts-blink 5s ease-in-out 4.6s infinite}
.dts-eyeL{transform-origin:65px 45px;--dx:15px}
.dts-eyeR{transform-origin:95px 45px;--dx:-15px}
.dts-ping{transform-origin:80px 50px;opacity:0;animation:dts-ping 3.6s ease-out both}
.dts-ping2{animation-name:dts-ping2}
.dts-arc{stroke-dasharray:1;stroke-dashoffset:1;animation:dts-draw 3.6s ease-in-out both}
.dts-let{transform-box:fill-box;transform-origin:center;transform:scale(0);animation:dts-pop 3.6s both}
.dts-letR{animation-name:dts-popR}
@keyframes dts-split{0%{transform:translate(var(--dx),5px) scale(2.8)}9%{transform:translate(var(--dx),5px) scale(3.05)}18%{transform:translate(var(--dx),5px) scale(2.8)}27%{transform:translate(var(--dx),5px) scale(3.05)}36%,44%{transform:translate(var(--dx),5px) scale(2.8)}52%{transform:translate(calc(var(--dx) * .6),5px) scale(1.9,2.2)}64%{transform:translate(calc(var(--dx) * -.08),0) scale(.92,1.08)}72%,100%{transform:translate(0,0) scale(1)}}
@keyframes dts-ping{0%{opacity:.45;transform:scale(1)}18%{opacity:0;transform:scale(1.7)}100%{opacity:0}}
@keyframes dts-ping2{0%,18%{opacity:0;transform:scale(1)}19%{opacity:.45;transform:scale(1)}37%{opacity:0;transform:scale(1.7)}100%{opacity:0}}
@keyframes dts-draw{0%,57%{stroke-dashoffset:1;opacity:0}58%{stroke-dashoffset:1;opacity:1}82%,100%{stroke-dashoffset:0;opacity:1}}
@keyframes dts-pop{0%,56%{transform:scale(0)}63%{transform:scale(1.3)}68%,100%{transform:scale(1)}}
@keyframes dts-popR{0%,78%{transform:scale(0)}85%{transform:scale(1.3)}90%,100%{transform:scale(1)}}
@keyframes dts-blink{0%,92%,100%{transform:scale(1)}96%{transform:scale(1,.12)}}
@media (prefers-reduced-motion:reduce){.dts-eye,.dts-ping,.dts-arc,.dts-let{animation:none!important}.dts-arc{stroke-dashoffset:0}.dts-let{transform:none}.dts-ping{display:none}}
`;
function SmileSvg() {
  return (
    <svg viewBox="0 0 160 110" fill="none" className="h-full w-full">
      <style>{SMILE_CSS}</style>
      <defs>
        <filter id="dts-goo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
        </filter>
      </defs>
      <circle className="dts-ping" cx="80" cy="50" r="28" fill="#4fbf26" />
      <circle className="dts-ping dts-ping2" cx="80" cy="50" r="28" fill="#4fbf26" />
      <g filter="url(#dts-goo)">
        <circle className="dts-eye dts-eyeL" cx="65" cy="45" r="10" fill="#4fbf26" />
        <circle className="dts-eye dts-eyeR" cx="95" cy="45" r="10" fill="#4fbf26" />
      </g>
      <path className="dts-arc" pathLength="1" d="M43 66C55 91 105 91 117 66" stroke="#11457a" strokeWidth="4.5" strokeLinecap="round" />
      <g className="dts-let"><circle cx="43" cy="66" r="6.5" fill="#11457a" /><circle cx="43" cy="66" r="2.2" fill="#ffffff" /></g>
      <g className="dts-let dts-letR"><circle cx="117" cy="66" r="6.5" fill="#11457a" /><circle cx="117" cy="66" r="2.2" fill="#ffffff" /></g>
    </svg>
  );
}

// The green update-dot that turns into the מ'חדש smile (assets/animations/update-to-smile.svg).
// The image is only mounted once the block scrolls into view, so the 3.6s animation plays where people can see it.
function DotToSmile({ className }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return (
    <div ref={ref} className={className} aria-hidden>
      {seen && <SmileSvg />}
    </div>
  );
}

const NEEDS = ['בעל מקצוע', 'מוצר לקנייה', 'שירות לאירוע'];

export function BotQuiz({ feed }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [a, setA] = useState({ need: '', category: '', city: '' });
  const total = 3;
  const finish = (ans = a) => {
    const p = new URLSearchParams();
    if (ans.need && ans.need !== 'בעל מקצוע') p.set('q', ans.need.replace('לקנייה', '').replace('לאירוע', 'אירוע').trim());
    if (ans.category) p.set('category', ans.category);
    if (ans.city) p.set('city', ans.city);
    navigate(`/Search?${p.toString()}`);
  };
  const choose = (k, v) => setA((x) => ({ ...x, [k]: x[k] === v ? '' : v }));
  const showNew = () => document.getElementById('whats-new')?.scrollIntoView({ behavior: 'smooth' });
  const q = [
    { title: 'מה אתם צריכים?', key: 'need', options: NEEDS, extra: <Chip onClick={showNew}>לא בטוח/ה — תראו לי חדש</Chip> },
    { title: 'באיזה תחום?', key: 'category', options: feed.categories.slice(0, 10).map((c) => c.name) },
    { title: 'באיזה אזור?', key: 'city', options: feed.cities.slice(0, 12) },
  ][step];
  return (
    <Shell>
      <Card tone="cream" className="grid items-center gap-8 p-6 lg:grid-cols-[1fr_1.3fr] lg:p-10">
        <div className="relative">
          <DotToSmile className="-ms-3 mb-1 h-[88px] w-[128px]" />
          <h2 className="ds-h1">לא יודעים מה לחפש?<br />הבוט ישאל 3 שאלות קצרות<br />ויכוון אתכם</h2>
        </div>
        <Card className="flex flex-col gap-4 p-6">
          <p className="ds-sm font-bold text-[var(--ds-yellow)]">0{step + 1}/{total}</p>
          <h3 className="ds-h4">{q.title}</h3>
          <div className="flex flex-wrap gap-2">
            {q.options.map((o) => <Chip key={o} active={a[q.key] === o} onClick={() => choose(q.key, o)}>{o}</Chip>)}
            {q.extra}
          </div>
          <div className="flex gap-3 pt-2">
            {step < total - 1
              ? <Button arrow onClick={() => setStep(step + 1)}>הבא</Button>
              : <Button arrow onClick={() => finish()}>תראו לי תוצאות</Button>}
            {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}>חזרה</Button>}
          </div>
        </Card>
      </Card>
    </Shell>
  );
}

// ---------- deals / products ----------

const DEAL_FILTERS = [
  ['new', 'הכי חדשים'],
  ['ending', 'נגמרים בקרוב'],
  ['community', 'בקהילה שלי'],
  ['online', 'אונליין'],
];

export function DealsSection({ feed, user }) {
  const [filter, setFilter] = useState('new');
  const hasPrefs = !!user && ((user.communities || []).length > 0 || (user.interests || []).length > 0);
  const list = useMemo(() => {
    const all = feed.deals;
    if (filter === 'ending') return all.filter((d) => d.ends).sort((a, b) => new Date(a.ends) - new Date(b.ends));
    if (filter === 'community') return hasPrefs ? all.filter((d) => inMyCommunity(d.business, user)) : [];
    if (filter === 'online') return all.filter((d) => d.business.cities.includes('ארצי')); // "ארצי" is how businesses mark online / nationwide service
    return all;
  }, [feed.deals, filter, hasPrefs, user]);

  // likes: which deals this user liked (their own DealLike rows) + local overrides after a click
  const { data: myLikes = [] } = useQuery({
    queryKey: ['my-deal-likes', user?.email],
    enabled: !!user?.email,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => (await base44.entities.DealLike.filter({ user_email: user.email }, '-created_date', 500).catch(() => [])).map((l) => l.deal_id),
  });
  const likeKeys = feed.deals.map((d) => d.likeKey).filter(Boolean);
  const { data: counts = {} } = useQuery({
    queryKey: ['deal-like-counts', likeKeys.join(',')],
    enabled: likeKeys.length > 0,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const res = await base44.functions.invoke('toggleDealLike', { counts: likeKeys }).catch(() => null);
      return res?.data?.counts || {};
    },
  });
  const [touched, setTouched] = useState({}); // likeKey → { liked, likes }
  const likeState = (d) => touched[d.likeKey] || { liked: myLikes.includes(d.likeKey), likes: counts[d.likeKey] || 0 };
  const toggleLike = async (d) => {
    if (!user) { base44.auth.redirectToLogin(window.location.href); return; }
    const cur = likeState(d);
    const next = { liked: !cur.liked, likes: Math.max(0, cur.likes + (cur.liked ? -1 : 1)) };
    setTouched((t) => ({ ...t, [d.likeKey]: next }));
    try {
      const res = await base44.functions.invoke('toggleDealLike', { dealId: d.likeKey });
      const body = res?.data || res;
      if (body && typeof body.likes === 'number') setTouched((t) => ({ ...t, [d.likeKey]: { liked: body.liked, likes: body.likes } }));
    } catch {
      setTouched((t) => ({ ...t, [d.likeKey]: cur }));
    }
  };

  if (!feed.deals.length) return null;
  const toPrefs = () => (user ? (window.location.href = createPageUrl('Dashboard')) : base44.auth.redirectToLogin(createPageUrl('Dashboard')));

  return (
    <Shell id="deals">
      <SectionHead title="מבצעים" highlight="חדשים" className="mb-6" />
      <div className="mb-8 flex flex-wrap items-center gap-2">
        {DEAL_FILTERS.map(([k, l]) => <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Chip>)}
      </div>
      {list.length ? (
        <div className="ds-swipe grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, 6).map((d) => <DealCard key={d.key} d={d} like={d.likeKey ? likeState(d) : null} onLike={() => toggleLike(d)} />)}
        </div>
      ) : (
        <Card tone="soft" className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="ds-sm font-semibold text-[var(--ds-blue)]">
            {filter === 'community' && !hasPrefs ? 'סמנו באזור האישי לאיזו קהילה אתם שייכים, ונראה לכם את המבצעים שלה.' : 'אין כרגע מבצעים כאלה — שווה להציץ שוב בקרוב.'}
          </p>
          {filter === 'community' && !hasPrefs && <Button size="sm" onClick={toPrefs}>לבחירת קהילה</Button>}
        </Card>
      )}
    </Shell>
  );
}

// Deal card (Figma "מבצעים חדשים"): yellow-outlined label, business + validity chips, details link and likes
function DealCard({ d, like, onLike }) {
  return (
    <Link to={d.business.url} className="group block h-full">
      <article className="flex h-full flex-col overflow-hidden rounded-[22px] border-[0.5px] border-[rgba(17,69,122,0.5)] bg-white shadow-[0_0_20px_rgba(17,69,122,0.12)] transition-shadow group-hover:shadow-[0_6px_28px_rgba(17,69,122,0.22)]">
        <Thumb src={d.image} className="aspect-[384/169] w-full" />
        <div className="flex flex-1 flex-col items-start gap-2 px-4 pb-3 pt-3.5">
          <span className="inline-flex h-6 items-center rounded-full border border-[var(--ds-yellow)] bg-[#fef3cd] px-2.5 text-[12.3px] text-[var(--ds-blue)]">{d.label || d.badge}</span>
          <h3 className="line-clamp-2 text-[17px] font-bold leading-[1.35] text-[var(--ds-blue)]">{d.title}</h3>
          <span className={FEED_CHIP}><MapPin className="h-4 w-4" />{d.business.name}{d.business.city && ` · ${d.business.city}`}</span>
          <span className={FEED_CHIP}><Clock className="h-4 w-4" />{d.ends && shortDate(d.ends) ? `תקף עד ${shortDate(d.ends)}` : 'ללא הגבלת זמן'}</span>
          <div className="mt-auto flex w-full items-center justify-between border-t border-[rgba(17,69,122,0.13)] pt-3">
            <span className="text-[13.3px] text-[var(--ds-blue)] transition-transform group-hover:-translate-x-1">לפרטים ←</span>
            {like && (
              <button
                type="button"
                aria-pressed={like.liked}
                aria-label={like.liked ? 'ביטול לייק' : 'לייק למבצע'}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onLike(); }}
                className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13.3px] text-[var(--ds-blue)] transition-colors', like.liked ? 'bg-[var(--ds-yellow)] font-bold' : 'bg-[rgba(102,118,135,0.1)] hover:bg-[#fef3cd]')}
              >
                {like.likes}<Heart className={cn('h-4 w-4 transition-transform active:scale-125', like.liked && 'fill-current')} />
              </button>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}

const KIND = { product: 'מוצר', service: 'שירות', package: 'חבילה' };

export function ProductsSection({ feed }) {
  const [tab, setTab] = useState('all');
  if (!feed.products.length) return null;
  const kinds = [...new Set(feed.products.map((p) => p.kind || 'product'))];
  const list = (tab === 'all' ? feed.products : feed.products.filter((p) => (p.kind || 'product') === tab)).slice(0, 6);
  return (
    <Shell id="products">
      <SectionHead title="מוצרים ושירותים" highlight="חדשים" subtitle="כל מה שנוסף לאינדקס לאחרונה" className="mb-6" />
      {kinds.length > 1 && <div className="mb-8 flex flex-wrap items-center gap-2">{[['all', 'הכול'], ...kinds.map((k) => [k, KIND[k] === 'חבילה' ? 'חבילות' : `${KIND[k]}ים`])].map(([k, l]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{l}</Chip>)}</div>}
      <div className="ds-swipe grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <Link key={p.id} to={p.business.url} className="group block">
            <Card className="flex h-full flex-col overflow-hidden group-hover:shadow-[var(--ds-shadow-raised)]">
              <Thumb src={p.image_url || p.business.image} className="aspect-[16/9] w-full" />
              <div className="flex flex-1 flex-col items-start gap-2 p-5">
                <Badge>{KIND[p.kind] || 'מוצר'}</Badge>
                <h3 className="ds-h4">{p.name}</h3>
                <span className="ds-xs inline-flex items-center gap-1 rounded-full bg-[var(--ds-surface-blue)] px-2.5 py-1"><MapPin className="h-3 w-3" />{p.business.name}{p.business.city && ` · ${p.business.city}`}</span>
                <div className="mt-auto w-full border-t border-[var(--ds-border-soft)] pt-3"><Price price={p.price} was={p.compare_at_price} className="[&>span:first-child]:text-[20px]" /></div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </Shell>
  );
}

// ---------- free tools (the platform's real tools) ----------

// Illustrations for the tool cards: small drawn mock-ups of each tool, in the site's language
const Line = ({ w, className }) => <span className={cn('block h-1.5 rounded-full bg-[rgba(17,69,122,0.14)]', className)} style={{ width: w }} />;

function MailArt() {
  return (
    <div className="relative mx-auto h-full w-[78%] max-w-[260px] pt-5">
      <div className="h-full overflow-hidden rounded-t-[14px] bg-white shadow-[0_10px_28px_rgba(17,69,122,0.18)]">
        <div className="flex items-center gap-1.5 bg-[var(--ds-blue)] px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-white/40" /><span className="h-2 w-2 rounded-full bg-white/40" /><span className="h-2 w-2 rounded-full bg-white/40" />
          <span className="ms-auto text-[10px] font-bold text-white">מבצע לחג 🎉</span>
        </div>
        <div className="flex flex-col items-center gap-2 p-3">
          <div className="flex h-12 w-full items-center justify-center rounded-[8px] bg-[var(--ds-yellow)] text-[13px] font-black text-[var(--ds-blue)]">20% הנחה</div>
          <Line w="85%" /><Line w="65%" />
          <span className="mt-1 rounded-full bg-[var(--ds-blue)] px-4 py-1 text-[9px] font-bold text-white">להזמנה</span>
        </div>
      </div>
      <span className="absolute -left-2 top-2 rotate-[-8deg] rounded-full bg-[var(--ds-green)] px-2.5 py-1 text-[10px] font-bold text-white shadow-md">נשלח ✓</span>
    </div>
  );
}

function LandingArt() {
  return (
    <div className="relative mx-auto h-full w-[82%] max-w-[270px] pt-5">
      <div className="h-full overflow-hidden rounded-t-[14px] bg-white shadow-[0_10px_28px_rgba(17,69,122,0.18)]">
        <div className="flex items-center gap-1.5 border-b border-[rgba(17,69,122,0.1)] px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ff6b5e]" /><span className="h-2 w-2 rounded-full bg-[var(--ds-yellow)]" /><span className="h-2 w-2 rounded-full bg-[var(--ds-green)]" />
          <span className="ms-2 h-3 flex-1 rounded-full bg-[rgba(17,69,122,0.07)]" />
        </div>
        <img src="/ds/templates/sA.jpg" alt="" className="h-full w-full object-cover object-top" loading="lazy" />
      </div>
    </div>
  );
}

function CalendarArt() {
  const days = Array.from({ length: 14 }, (_, i) => i + 1);
  return (
    <div className="relative mx-auto flex h-full w-[86%] max-w-[280px] items-end gap-3 pt-5">
      <div className="h-full flex-1 overflow-hidden rounded-t-[14px] bg-white p-2.5 shadow-[0_10px_28px_rgba(17,69,122,0.18)]">
        <div className="mb-2 flex items-center justify-between"><b className="text-[11px] text-[var(--ds-blue)]">כסלו</b><span className="h-2 w-8 rounded-full bg-[rgba(17,69,122,0.14)]" /></div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => (
            <span key={d} className={cn('flex aspect-square items-center justify-center rounded-[5px] text-[8px]', d === 10 ? 'bg-[var(--ds-yellow)] font-black text-[var(--ds-blue)]' : 'bg-[rgba(17,69,122,0.06)] text-[var(--ds-ink-muted)]')}>{d}</span>
          ))}
        </div>
      </div>
      {/* kosher phone */}
      <div className="mb-[-6px] flex w-[74px] shrink-0 flex-col items-center rounded-t-[16px] bg-[var(--ds-blue)] px-2 pb-3 pt-2.5 shadow-[0_10px_24px_rgba(17,69,122,0.3)]">
        <div className="w-full rounded-[6px] bg-[#fef3cd] px-1.5 py-2 text-center">
          <BellRing className="mx-auto h-3.5 w-3.5 text-[var(--ds-blue)]" />
          <b className="mt-1 block text-[9px] leading-tight text-[var(--ds-blue)]">פגישה<br />10:00</b>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1">{Array.from({ length: 6 }, (_, i) => <span key={i} className="h-2 w-3 rounded-[3px] bg-white/30" />)}</div>
      </div>
    </div>
  );
}

const TOOLS = [
  { label: 'מעצב המיילים', text: 'עיצוב ושליחת מיילים שיווקיים ישירות מה-Gmail שלכם', to: '/EmailDesignerHome', icon: Mail, art: MailArt },
  { label: 'דף נחיתה לעסק', text: 'בונים דף נחיתה מעוצב לעסק בכמה דקות', to: '/Dashboard', icon: LayoutTemplate, art: LandingArt },
  { label: 'תזכורות יומן לטלפון הכשר', text: 'אירועי יומן גוגל מגיעים כצינתוק לטלפון', to: '/TzintukCalendar', icon: BellRing, art: CalendarArt },
];

export function ToolsBlock({ user }) {
  const openAccount = () => (user ? (window.location.href = createPageUrl('Dashboard')) : base44.auth.redirectToLogin(createPageUrl('Dashboard')));
  return (
    <Shell>
      <Card tone="cream" className="p-6 lg:p-10">
        <SectionHead title={<>כלים <Highlight>חינמיים</Highlight> לעסקים</>} subtitle="ערך אמיתי שמחזיר בעלי עסקים לאתר — גם בלי לחפש משהו" className="mb-8" />
        <div className="grid gap-5 md:grid-cols-3">
          {TOOLS.map(({ label, text, to, icon: Icon, art: Art }) => (
            <Link key={label} to={to} className="group">
              <Card tone="soft" className="flex h-full flex-col overflow-hidden transition-colors group-hover:bg-[#e3ebf5]">
                <div aria-hidden className="h-[170px] overflow-hidden bg-[rgba(251,196,3,0.16)]">
                  <Art />
                </div>
                <div className="flex flex-1 flex-col items-start gap-3 p-6">
                <h3 className="ds-h4 flex items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ds-r-sm)] bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Icon className="h-4 w-4" /></span>{label}</h3>
                <p className="ds-sm text-[var(--ds-ink-neutral)]">{text}</p>
                <span className="ds-sm mt-auto font-bold">לכלי החינמי ←</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[var(--ds-yellow)] pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="ds-h4">יש לכם עסק? כל הכלים פתוחים בחינם אחרי הרשמה</p>
            <p className="ds-sm text-[var(--ds-ink-muted)]">פתחו עכשיו כרטיס עסק ותתחילו להנות מכל מה שחדש</p>
          </div>
          <Button pill={false} onClick={openAccount}>פתיחת חשבון עסק</Button>
        </div>
      </Card>
    </Shell>
  );
}

// ---------- consumer news ----------

export function NewsSection({ feed }) {
  if (!feed.news.length) return null;
  const [lead, ...rest] = feed.news;
  return (
    <Shell id="news">
      <SectionHead title="חדשות" highlight="צרכנות" subtitle="מעודכן יומית" className="mb-8" />
      <div className={cn('grid gap-6', rest.length && 'lg:grid-cols-[1.7fr_1fr]')}>
        <Card className="overflow-hidden">
          {lead.image_url && <Thumb src={lead.image_url} className="aspect-[16/6] w-full" />}
          <div className="flex flex-col items-start gap-3 p-6">
            {lead.category && <Badge>{lead.category}</Badge>}
            <h3 className="ds-h2">{lead.title}</h3>
            {lead.summary && <p className="ds-body text-[var(--ds-ink-neutral)]">{lead.summary}</p>}
            {lead.source_url && <a href={lead.source_url} target="_blank" rel="noopener noreferrer" className="ds-sm font-bold">לכתבה ←</a>}
          </div>
        </Card>
        {rest.length > 0 && (
          <Card className="p-6">
            <h3 className="ds-h4 mb-3 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[var(--ds-green)]" />עוד בחדשות</h3>
            <ul className="divide-y divide-[var(--ds-border-soft)]">
              {rest.map((n) => (
                <li key={n.id} className="py-3">
                  {n.source_url ? <a href={n.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">{n.title}</a> : <p className="font-semibold">{n.title}</p>}
                  {n.category && <p className="ds-xs text-[var(--ds-ink-muted)]">{n.category}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </Shell>
  );
}

// ---------- categories ----------

// The animated category icons (public/ds/categories) matched to the site's super-categories by keyword
const iconFor = categoryIconFor;

export function CategoriesSection({ feed }) {
  if (!feed.categories.length) return null;
  return (
    <Shell id="categories" tone="cream">
      <SectionHead title="לפי" highlight="תחום" subtitle="כניסה מהירה לאינדקס — חלופה לחיפוש החופשי" link="/Directory" linkLabel="לכל התחומים" className="mb-8" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {feed.categories.slice(0, 12).map((c) => {
          const svg = iconFor(c.name);
          const Icon = svg ? null : getIconByKey(c.icon);
          return (
            <Link key={c.name} to={`/category/${slug(c.name)}`} className="flex flex-col items-center gap-2 rounded-[var(--ds-r-lg)] bg-[var(--ds-surface-blue)] p-5 text-center transition-colors hover:bg-[#e3ebf5]">
              {svg ? <img src={`/ds/categories/${svg}.svg`} alt="" className="h-14 w-14" /> : Icon ? <Icon className="h-10 w-10 text-[var(--ds-blue)]" /> : null}
              <span className="ds-sm font-bold">{c.name}</span>
              {!feed.hideCounts && <span className="ds-xs text-[var(--ds-ink-muted)]">{c.count} עסקים</span>}
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}

// ---------- join banner ----------

export function JoinBanner({ user }) {
  const add = () => (user ? (window.location.href = createPageUrl('Dashboard')) : base44.auth.redirectToLogin(createPageUrl('Dashboard')));
  return (
    <section className="bg-[var(--ds-yellow)] py-14 text-center">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-5 px-4">
        <RiseTitle className="ds-h1 text-white [text-shadow:0_1px_0_rgba(17,69,122,.15)]" text="בעלי עסק? הצטרפו לקהילה - 3 חודשים חינם" />
        <p className="ds-body-lg font-semibold text-[var(--ds-blue)]">דף עסק מלא · המלצות מהקהילה · פרסום מבצעים · כלים חינמיים</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="outline" size="lg" pill={false} className="ds-btn-clouds ds-btn-clouds--white border-0 hover:border-0" onClick={add}>הוספת העסק שלי</Button>
          <Button as={Link} to={createPageUrl('JoinUs')} variant="ghost" size="lg" pill={false} className="ds-btn-clouds ds-btn-clouds--yellow border border-white text-white hover:bg-transparent">איך זה עובד?</Button>
        </div>
      </div>
    </section>
  );
}

// Title whose words rise out of a mask one after another when it scrolls into view
function RiseTitle({ text, className }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const words = text.split(' ');
  return (
    <h2 ref={ref} className={cn('ds-rise', inView && 'is-in', className)} aria-label={text}>
      <span aria-hidden>
        {words.map((w, i) => (
          <React.Fragment key={i}>
            <span className="ds-rise-word"><span style={{ '--i': i }}>{w}</span></span>{i < words.length - 1 && ' '}
          </React.Fragment>
        ))}
      </span>
    </h2>
  );
}

export { Highlight };
