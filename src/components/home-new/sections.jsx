import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Eye, Clock, ChevronLeft, ChevronRight, Mail, LayoutTemplate, BellRing } from 'lucide-react';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { getIconByKey } from '@/lib/iconMap';
import { Button, Badge, Chip, Card, Price, SectionHead, Highlight, Smile, Dot } from '@/components/ds';

const slug = (name) => encodeURIComponent((name || '').trim().replace(/\s+/g, '-'));
const shortDate = (iso) => { const d = new Date(iso); return isNaN(d) ? null : `${d.getDate()}.${d.getMonth() + 1}`; };

export function Shell({ id, tone, children, className }) {
  return (
    <section id={id} className={cn('py-14 lg:py-20', tone === 'cream' && 'bg-[var(--ds-surface-cream)]', className)}>
      <div className="mx-auto w-full max-w-[1240px] px-4 lg:px-6">{children}</div>
    </section>
  );
}

function Thumb({ src, className }) {
  return src ? <img src={src} alt="" loading="lazy" className={cn('object-cover', className)} /> : <div className={cn('bg-[var(--ds-surface-blue)]', className)} aria-hidden />;
}

// ---------- hero: title, the bag with the search, category chips, "טרי מהשבוע" ----------

export function HomeHero({ feed, banners }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (city) p.set('city', city);
    if (category) p.set('category', category);
    navigate(`/Search?${p.toString()}`);
  };
  const select = 'h-11 w-full min-w-0 appearance-none bg-transparent text-[16px] font-bold text-[var(--ds-ink)] outline-none';
  return (
    <section className="bg-[var(--ds-surface-cream)] pb-10 pt-10 lg:pt-14">
      <div className="mx-auto max-w-[1240px] px-4 lg:px-6">
        <h1 className="text-center text-[40px] font-black leading-tight lg:text-[64px]">
          <span className="text-[var(--ds-ink)]">מה חדש?</span> <span className="text-[var(--ds-yellow)] [text-shadow:0_2px_0_rgba(17,69,122,.08)]">יש חדש!</span>
        </h1>
        <Smile className="relative z-10 mx-auto -mb-[42px] mt-1 w-[180px] lg:-mb-[60px] lg:w-[260px]" />
        <div className="relative px-4 pb-8 pt-12 lg:px-10 lg:pt-16">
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
            {feed.cities.length > 0 && (
              <label className="flex flex-col border-[var(--ds-border-soft)] px-3 md:border-s">
                <span className="ds-xs text-[var(--ds-ink-muted)]">אזור</span>
                <select value={city} onChange={(e) => setCity(e.target.value)} className={select}>
                  <option value="">כל האזורים</option>
                  {feed.cities.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            )}
            {feed.categories.length > 0 && (
              <label className="flex flex-col border-[var(--ds-border-soft)] px-3 md:border-s">
                <span className="ds-xs text-[var(--ds-ink-muted)]">תחום</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={select}>
                  <option value="">כל התחומים</option>
                  {feed.categories.map((c) => <option key={c.name}>{c.name}</option>)}
                </select>
              </label>
            )}
            <Button type="submit" size="lg" pill={false} className="w-full md:w-auto"><Search className="h-4 w-4" />חיפוש</Button>
          </form>
          {feed.categories.length > 0 && (
            <div className="mx-auto mt-5 flex max-w-[1000px] flex-wrap justify-center gap-2">
              {feed.categories.slice(0, 8).map((c) => (
                <Link key={c.name} to={`/category/${slug(c.name)}`} className="rounded-full bg-white px-4 py-1.5 text-[14px] font-bold text-[var(--ds-ink)] shadow-sm hover:bg-[var(--ds-surface-blue)]">{c.name}</Link>
              ))}
            </div>
          )}
          </div>
        </div>
        {banners && <div className="mt-8">{banners}</div>}
        <FreshRow items={feed.fresh} />
      </div>
    </section>
  );
}

function FreshRow({ items }) {
  const ref = useRef(null);
  if (!items.length) return null;
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  return (
    <div className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="ds-h3">טרי מהשבוע</h2>
        <div className="flex gap-2">
          <button type="button" aria-label="הקודם" onClick={() => scroll(1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--ds-border-soft)] bg-white"><ChevronRight className="h-4 w-4" /></button>
          <button type="button" aria-label="הבא" onClick={() => scroll(-1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--ds-border-soft)] bg-white"><ChevronLeft className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={ref} className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
        {items.map((x) => (
          <Link key={x.key} to={x.url} className="flex w-[200px] shrink-0 snap-start items-start gap-3 rounded-[var(--ds-r-md)] border border-[var(--ds-border-soft)] bg-white p-3 hover:shadow-[var(--ds-shadow-card)]">
            <div className="min-w-0 flex-1">
              <Badge tone="yellow" className="mb-1">{x.tag}</Badge>
              <p className="ds-sm line-clamp-2 font-bold">{x.title}</p>
              {x.sub && <p className="ds-xs truncate text-[var(--ds-ink-muted)]">{x.sub}</p>}
            </div>
            <Thumb src={x.image} className="h-12 w-12 shrink-0 rounded-[var(--ds-r-sm)]" />
          </Link>
        ))}
      </div>
    </div>
  );
}

// ---------- מה חדש ----------

function BusinessFeedCard({ b }) {
  return (
    <Link to={b.url} className="group block">
      <Card className="flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-[var(--ds-shadow-raised)]">
        <div className="relative">
          <Thumb src={b.image} className="aspect-[16/7] w-full" />
          {b.category && <Badge tone="yellow" className="absolute right-3 top-3">{b.category}</Badge>}
          <div className="absolute -bottom-9 left-1/2 z-10 flex h-[72px] w-[72px] -translate-x-1/2 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-white shadow-[var(--ds-shadow-card)]">
            {b.logo ? <img src={b.logo} alt="" className="h-full w-full object-cover" /> : <span className="text-[24px] font-black text-[var(--ds-blue)]">{(b.businessName || b.name)?.[0]}</span>}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5 pt-11">
          <h3 className="ds-h3 line-clamp-1">{b.name}</h3>
          {b.description && <p className="ds-sm line-clamp-2 text-[var(--ds-ink-neutral)]">{b.description}</p>}
          <div className="mt-auto flex flex-wrap gap-2 border-t border-[var(--ds-border-soft)] pt-3 ds-xs">
            {b.city && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ds-surface-blue)] px-2.5 py-1"><MapPin className="h-3 w-3" />{b.city}</span>}
            {b.views > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ds-surface-blue)] px-2.5 py-1"><Eye className="h-3 w-3" />{b.views} צפיות</span>}
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function WhatsNew({ feed }) {
  const [tab, setTab] = useState('all');
  const tabs = [['all', 'הכול'], feed.newest.length && ['biz', 'עסקים חדשים'], feed.deals.length && ['deals', 'מבצעים'], feed.products.length && ['products', 'מוצרים ושירותים']].filter(Boolean);
  const items = useMemo(() => {
    const deals = feed.deals.map((d) => ({ ...d.business, businessName: d.business.name, key: d.key, name: d.title, description: `${d.business.name}${d.business.city ? ' · ' + d.business.city : ''}`, image: d.image, category: d.badge, created: d.created }));
    const products = feed.products.map((p) => ({ ...p.business, businessName: p.business.name, key: `p${p.id}`, name: p.name, description: p.description || p.business.name, image: p.image_url || p.business.image, category: 'מוצר חדש', created: p.created_date }));
    const biz = feed.newest.map((b) => ({ ...b, key: `b${b.id}`, category: b.category || 'עסק חדש' }));
    // "הכול": take turns — a new business, a deal, a product — so no single kind floods the feed
    const all = [];
    for (let i = 0; all.length < 6 && i < 12; i++) [biz[i], deals[i], products[i]].forEach((x) => x && all.length < 6 && all.push(x));
    const pick = { biz, deals, products, all };
    return (pick[tab] || []).slice(0, 6);
  }, [feed, tab]);
  if (!feed.newest.length && !feed.deals.length && !feed.products.length) return null;
  return (
    <Shell id="whats-new">
      <SectionHead title="מה" highlight="חדש" subtitle="מה השתנה מאז הכניסה הקודמת" link="/NewestBusinesses" linkLabel="לכל העסקים" className="mb-6" />
      {tabs.length > 2 && <div className="mb-8 flex flex-wrap gap-2">{tabs.map(([k, l]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{l}</Chip>)}</div>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((b) => <BusinessFeedCard key={b.key} b={b} />)}
      </div>
    </Shell>
  );
}

// ---------- the 3-question bot ----------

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
          <Dot pulse className="mb-4" />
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

export function DealsSection({ feed }) {
  if (!feed.deals.length) return null;
  return (
    <Shell id="deals">
      <SectionHead title="מבצעים" highlight="חדשים" subtitle="מבצעים שווים, עדכניים, של חברי הקהילה" className="mb-8" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {feed.deals.slice(0, 6).map((d) => (
          <Link key={d.key} to={d.business.url} className="group block">
            <Card className="flex h-full flex-col overflow-hidden group-hover:shadow-[var(--ds-shadow-raised)]">
              <Thumb src={d.image} className="aspect-[16/9] w-full" />
              <div className="flex flex-1 flex-col items-start gap-2 p-5">
                <Badge>{d.badge}</Badge>
                <h3 className="ds-h4 line-clamp-2">{d.title}</h3>
                <span className="ds-xs inline-flex items-center gap-1 rounded-full bg-[var(--ds-surface-blue)] px-2.5 py-1"><MapPin className="h-3 w-3" />{d.business.name}{d.business.city && ` · ${d.business.city}`}</span>
                {d.ends && shortDate(d.ends) && <span className="ds-xs inline-flex items-center gap-1 rounded-full bg-[var(--ds-surface-blue)] px-2.5 py-1"><Clock className="h-3 w-3" />תקף עד {shortDate(d.ends)}</span>}
                <span className="ds-sm mt-auto self-end pt-3 font-bold">לפרטים ←</span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </Shell>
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
      {kinds.length > 1 && <div className="mb-8 flex flex-wrap gap-2">{[['all', 'הכול'], ...kinds.map((k) => [k, KIND[k] === 'חבילה' ? 'חבילות' : `${KIND[k]}ים`])].map(([k, l]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{l}</Chip>)}</div>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

const TOOLS = [
  { label: 'מעצב המיילים', text: 'עיצוב ושליחת מיילים שיווקיים ישירות מה-Gmail שלכם', to: '/EmailDesignerHome', icon: Mail },
  { label: 'דף נחיתה לעסק', text: 'בונים דף נחיתה מעוצב לעסק בכמה דקות', to: '/Dashboard', icon: LayoutTemplate },
  { label: 'תזכורות יומן לטלפון הכשר', text: 'אירועי יומן גוגל מגיעים כצינתוק לטלפון', to: '/TzintukCalendar', icon: BellRing },
];

export function ToolsBlock({ user }) {
  const openAccount = () => (user ? (window.location.href = createPageUrl('Dashboard')) : base44.auth.redirectToLogin(createPageUrl('Dashboard')));
  return (
    <Shell>
      <Card tone="cream" className="p-6 lg:p-10">
        <SectionHead title={<>כלים <Highlight>חינמיים</Highlight> לעסקים</>} subtitle="ערך אמיתי שמחזיר בעלי עסקים לאתר — גם בלי לחפש משהו" className="mb-8" />
        <div className="grid gap-5 md:grid-cols-3">
          {TOOLS.map(({ label, text, to, icon: Icon }) => (
            <Link key={label} to={to} className="group">
              <Card tone="soft" className="flex h-full flex-col items-start gap-3 p-6 transition-colors group-hover:bg-[#e3ebf5]">
                <span className="flex h-12 w-12 items-center justify-center rounded-[var(--ds-r-md)] bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Icon className="h-6 w-6" /></span>
                <h3 className="ds-h4">{label}</h3>
                <p className="ds-sm text-[var(--ds-ink-neutral)]">{text}</p>
                <span className="ds-sm mt-auto font-bold">לכלי החינמי ←</span>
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
const ICONS = [
  [/מזון|אוכל|מסעד|קייטרינג/, 'food'], [/ביגוד|אופנה|קניות|טקסטיל/, 'clothing'], [/שיפוצ|בני|לבית|נדל/, 'renovation'],
  [/בריאות|רפואה|טיפוח|קוסמטיקה/, 'health'], [/חינוך|לימוד|הדרכה|ילדים/, 'education'], [/אירוע|שמחות|מוזיקה/, 'events'],
  [/פיננס|משפט|ביטוח|השקע/, 'finance'], [/מחשב|תקשורת|סלולר|B2B/, 'computers'], [/רכב|תחבורה|משלוח|תיירות/, 'vehicles'],
  [/ניקיון|תחזוקה/, 'cleaning'], [/יודאיקה|קודש|ספרים|סת"ם/, 'judaica'], [/חסד|גמ"ח|גמ״ח/, 'chesed'],
];
const iconFor = (name) => ICONS.find(([re]) => re.test(name))?.[1];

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
        <h2 className="ds-h1 text-white [text-shadow:0_1px_0_rgba(17,69,122,.15)]">בעלי עסק? הצטרפו לקהילה — 3 חודשים חינם</h2>
        <p className="ds-body-lg font-semibold text-[var(--ds-blue)]">דף עסק מלא · המלצות מהקהילה · פרסום מבצעים · כלים חינמיים</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="outline" size="lg" pill={false} className="border-0" onClick={add}>הוספת העסק שלי</Button>
          <Button as={Link} to={createPageUrl('JoinUs')} variant="ghost" size="lg" pill={false} className="border border-white text-white hover:bg-white/15">איך זה עובד?</Button>
        </div>
      </div>
    </section>
  );
}

export { Highlight };
