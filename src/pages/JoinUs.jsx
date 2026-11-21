import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle, Star, ChevronLeft, ArrowLeft, MapPin, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import JoinUsSeoContent from '@/components/joinus/JoinUsSeoContent';
import FaqSection from '@/components/FaqSection';
import { FAQ_EXPOSURE, FAQ_MINISITE, FAQ_PLANS } from '@/lib/businessFaq';
import { SectionHead, Highlight, LogoMark, Smile, Button as DsButton } from '@/components/ds';
import { NEIGHBORHOOD_TO_CITY } from '@/lib/businessLocationUtils';

const BENEFITS = [
    { icon: 'target', title: 'חשיפה ממוקדת', text: 'הגע לקהל החרדי שמחפש בדיוק את השירות שלך' },
    { icon: 'mail', title: 'פרסום ישיר במייל', text: 'הגענו לאלפי נמענים חרדיים בכל חודש' },
    { icon: 'star', title: 'המלצות אמיתיות', text: 'לקוחות מרוצים ממליצים עליך בפלטפורמה' },
    { icon: 'dashboard', title: 'לוח בקרה מלא', text: 'נהל את הפרסום, עקוב אחרי צפיות והמלצות' },
    { icon: 'price', title: 'מתחילים בחינם', text: 'מצטרפים ומפרסמים ללא עלות וללא התחייבות' },
    { icon: 'rocket', title: 'הקמה מהירה', text: 'בתוך דקות העסק שלך מפורסם ומוצג' },
];

export default function JoinUs() {
    const navigate = useNavigate();
    const routeParams = useParams();
    const urlParams = new URLSearchParams(window.location.search);
    // Support clean URLs (/JoinUs/:category/:city) with fallback to query params
    const categoryParam = routeParams.category || urlParams.get('category') || '';
    const cityParam = routeParams.city || urlParams.get('city') || '';

    const [stats, setStats] = useState({ businesses: 0, categories: 0 });

    // אם cityParam היא שכונה - נציג גם את עיר-האם
    const parentCity = NEIGHBORHOOD_TO_CITY[cityParam];
    const categoryCitySlug = `${categoryParam}-${cityParam}`
        .replace(/\s+/g, '-')
        .replace(/[^\u0590-\u05FFa-zA-Z0-9-]/g, '');
    const fullLocationLabel = parentCity ? `${cityParam}, ${parentCity}` : cityParam;

    useEffect(() => {
        const title = categoryParam && cityParam
            ? `פרסום עסקי ${categoryParam} ב${fullLocationLabel} | הצטרפו ל"פרסום המונים"`
            : categoryParam
                ? `פרסום עסקי ${categoryParam} | הצטרפו ל"פרסום המונים"`
                : 'הצטרף אלינו | פרסום המונים - פרסם את העסק שלך';
        document.title = title;

        const desc = categoryParam && cityParam
            ? `פרסמו את העסק שלכם בתחום ${categoryParam} ב${fullLocationLabel} בחינם. חשיפה לקהילה החרדית${parentCity ? ` ב${parentCity}` : ` באזור ${cityParam}`}, ללא עלות וללא התחייבות.`
            : categoryParam
                ? `פרסמו את העסק שלכם בתחום ${categoryParam} בחינם, ללא עלות וללא התחייבות.`
                : 'פרסמו את העסק שלכם בפלטפורמה המובילה לקהילה החרדית. מתחילים בחינם, ללא עלות וללא התחייבות.';

        const setMeta = (name, content) => {
            let tag = document.querySelector(`meta[name="${name}"]`);
            if (!tag) { tag = document.createElement('meta'); tag.name = name; document.head.appendChild(tag); }
            tag.content = content;
        };
        const setOg = (prop, content) => {
            let tag = document.querySelector(`meta[property="${prop}"]`);
            if (!tag) { tag = document.createElement('meta'); tag.setAttribute('property', prop); document.head.appendChild(tag); }
            tag.content = content;
        };
        const setLink = (rel, href) => {
            let tag = document.querySelector(`link[rel="${rel}"]`);
            if (!tag) { tag = document.createElement('link'); tag.rel = rel; document.head.appendChild(tag); }
            tag.href = href;
        };

        setMeta('description', desc);
        if (categoryParam || cityParam) {
            const keywords = [
                categoryParam && `פרסום ${categoryParam}`,
                cityParam && `עסקים ב${cityParam}`,
                categoryParam && cityParam && `${categoryParam} ב${cityParam}`,
                parentCity && `${categoryParam} ב${parentCity}`,
                parentCity && `עסקים ב${parentCity}`,
                'פרסום עסקים', 'קהילה חרדית', 'פרסום המונים'
            ].filter(Boolean).join(', ');
            setMeta('keywords', keywords);
        }

        // Canonical ייחודי לכל שילוב קטגוריה×עיר — תמיד מצביע על הכתובת הנקייה
        const catSlug = categoryParam.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
        const citySlug = cityParam.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
        const canonicalUrl = categoryParam && cityParam
            ? `https://pirsum-hamonim.com/JoinUs/${encodeURIComponent(catSlug)}/${encodeURIComponent(citySlug)}`
            : `https://pirsum-hamonim.com/JoinUs`;

        setOg('og:title', title);
        setOg('og:description', desc);
        setOg('og:type', 'website');
        setOg('og:url', canonicalUrl);
        setLink('canonical', canonicalUrl);

        // BreadcrumbList JSON-LD — כתובות נקיות (ללא query params) בהתאמה ל-canonical
        const breadcrumbSchema = {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "דף הבית",
                    "item": "https://pirsum-hamonim.com/"
                },
                {
                    "@type": "ListItem",
                    "position": 2,
                    "name": categoryParam && cityParam
                        ? `פרסום ${categoryParam} ב${fullLocationLabel}`
                        : "הצטרף אלינו",
                    "item": canonicalUrl
                }
            ]
        };
        let breadcrumbScript = document.getElementById('breadcrumb-schema');
        if (!breadcrumbScript) {
            breadcrumbScript = document.createElement('script');
            breadcrumbScript.id = 'breadcrumb-schema';
            breadcrumbScript.type = 'application/ld+json';
            document.head.appendChild(breadcrumbScript);
        }
        breadcrumbScript.textContent = JSON.stringify(breadcrumbSchema);

        base44.entities.Business.filter({ is_active: true })
            .then(businesses => setStats({ businesses: businesses.length, categories: new Set(businesses.flatMap(b => b.categories || [])).size }))
            .catch(() => {});

        return () => {
            const oldScript = document.getElementById('breadcrumb-schema');
            if (oldScript) oldScript.remove();
        };
    }, [categoryParam, cityParam]);

    const startJoin = async () => {
        const isAuth = await base44.auth.isAuthenticated();
        if (isAuth) {
            navigate(createPageUrl("Dashboard") + "?action=new");
        } else {
            base44.auth.redirectToLogin(window.location.origin + createPageUrl("Dashboard") + "?action=new");
        }
    };

    return (
        <div className="min-h-screen bg-slate-50" dir="rtl">
            {/* Hero: same language as the home opening (cream band, yellow words, the smile, the yellow bag holding a white card) */}
            <section className="ds-root bg-[var(--ds-surface-cream)] pb-14 pt-10 lg:pb-20 lg:pt-14">
                <div className="mx-auto w-full max-w-[1100px] px-4 text-center lg:px-6">
                    {(categoryParam || cityParam) && (
                        <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-[14px] text-[var(--ds-ink-subtle)]">
                            <Link to={createPageUrl("Home")} className="hover:text-[var(--ds-blue)]">דף הבית</Link>
                            <ChevronLeft className="h-4 w-4" />
                            {categoryParam && cityParam && (
                                <>
                                    <Link to={`/c/${encodeURIComponent(categoryCitySlug)}`} className="hover:text-[var(--ds-blue)]">
                                        {categoryParam} ב{cityParam}{parentCity ? `, ${parentCity}` : ''}
                                    </Link>
                                    <ChevronLeft className="h-4 w-4" />
                                </>
                            )}
                            <span className="font-bold text-[var(--ds-blue)]">הצטרף אלינו</span>
                        </div>
                    )}

                    <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-bold text-[var(--ds-blue)] shadow-[0_4px_14px_rgba(17,69,122,0.08)]">
                        <span className="relative flex h-2.5 w-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-[var(--ds-green)] opacity-60" /><span className="relative h-2.5 w-2.5 rounded-full bg-[var(--ds-green)]" /></span>
                        מתחילים בחינם: מצטרפים ומפרסמים ללא עלות וללא התחייבות
                    </div>

                    <h1 className="text-[36px] font-black leading-tight text-[var(--ds-ink)] lg:text-[60px]">
                        {categoryParam && cityParam
                            ? <><span>פרסם את העסק שלך בתחום</span><br /><span className="text-[var(--ds-yellow)] [text-shadow:0_2px_0_rgba(17,69,122,.08)]">{categoryParam}</span> <span>ב{cityParam}{parentCity ? `, ${parentCity}` : ''}</span></>
                            : categoryParam
                                ? <><span>פרסם את העסק שלך בתחום</span><br /><span className="text-[var(--ds-yellow)] [text-shadow:0_2px_0_rgba(17,69,122,.08)]">{categoryParam}</span></>
                                : <><span className="whitespace-nowrap">הצטרף לפלטפורמה</span><br /><span className="whitespace-nowrap text-[var(--ds-yellow)] [text-shadow:0_2px_0_rgba(17,69,122,.08)]">המובילה לקהילה</span></>
                        }
                    </h1>

                    <Smile className="relative z-10 mx-auto -mb-[42px] mt-1 w-[180px] lg:-mb-[60px] lg:w-[260px]" />
                    <div className="relative px-4 pb-8 pt-12 lg:px-10 lg:pt-16">
                        {/* the bag: rounded yellow trapezoid, wide at the top and narrower at the bottom */}
                        <div aria-hidden className="absolute inset-0 origin-top rounded-[48px] bg-[var(--ds-yellow)] shadow-[var(--ds-shadow-raised)] [transform:perspective(1100px)_rotateX(7deg)]" />
                        <div className="relative mx-auto grid max-w-[900px] items-center gap-6 rounded-[var(--ds-r-lg)] bg-white p-6 text-start shadow-[var(--ds-shadow-card)] md:grid-cols-[1fr_auto] lg:p-8">
                            <div>
                                {categoryParam && cityParam && (
                                    <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--ds-surface-blue)] px-3 py-1 text-[13px] font-bold text-[var(--ds-blue)]">
                                        <MapPin className="h-4 w-4" />
                                        {parentCity
                                            ? `פרסום ממוקד לתושבי שכונת ${cityParam} וכל ${parentCity}`
                                            : `פרסום ממוקד לתושבי ${cityParam}`}
                                    </div>
                                )}
                                <p className="text-[18px] leading-relaxed text-[var(--ds-ink)] lg:text-[20px]">
                                    {stats.businesses > 0
                                        ? `הצטרף ל-${stats.businesses}+ עסקים שכבר מפרסמים ומגיעים לאלפי לקוחות חרדיים בכל חודש`
                                        : 'הגע לאלפי לקוחות חרדיים שמחפשים בדיוק את השירות שלך'}
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {['ללא עלות', 'ללא התחייבות', 'הקמה תוך דקות'].map((t) => (
                                        <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ds-surface-blue)] px-3 py-1 text-[14px] font-bold text-[var(--ds-blue)]">
                                            <Check className="h-3.5 w-3.5 text-[var(--ds-green)]" strokeWidth={3} />{t}
                                        </span>
                                    ))}
                                </div>
                                <DsButton size="lg" pill={false} onClick={startJoin} className="mt-6">
                                    מתחילים לפרסם בחינם <span aria-hidden>←</span>
                                </DsButton>
                            </div>
                            <div className="grid grid-cols-3 gap-3 md:w-[300px]">
                                {[
                                    [stats.businesses ? `${stats.businesses}+` : '…', 'עסקים פעילים'],
                                    [stats.categories ? `${stats.categories}+` : '…', 'קטגוריות'],
                                    ['₪0', 'להצטרפות'],
                                ].map(([n, l]) => (
                                    <div key={l} className="rounded-[18px] bg-[var(--ds-surface-cream)] px-2 py-4 text-center">
                                        <div className="text-[26px] font-black leading-none text-[var(--ds-blue)]">{n}</div>
                                        <div className="mt-1.5 text-[12.5px] text-[var(--ds-ink-subtle)]">{l}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* תוכן SEO ייחודי לקטגוריה×עיר */}
            {categoryParam && cityParam && (
                <div className="py-12 bg-slate-50">
                    <JoinUsSeoContent category={categoryParam} city={cityParam} />
                </div>
            )}

            <div className="container mx-auto px-4 max-w-5xl py-16 space-y-16">

                {/* Benefits */}
                <section>
                    <div className="ds-root"><SectionHead title="למה לפרסם" highlight="אצלנו?" align="center" className="mb-10" /></div>
                    <div className="ds-root grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {BENEFITS.map((b, i) => (
                            <div key={i} className="group flex items-start gap-4 rounded-[22px] border-[0.5px] border-[rgba(17,69,122,0.35)] bg-white p-6 shadow-[0_4px_18px_rgba(17,69,122,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[rgba(17,69,122,0.6)] hover:shadow-[0_10px_28px_rgba(17,69,122,0.12)]">
                                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[18px] bg-[var(--ds-surface-blue)] transition-transform duration-300 group-hover:scale-105">
                                    <img src={`/ds/benefits/${b.icon}.svg`} alt="" className="h-14 w-14" />
                                </div>
                                <div className="min-w-0 pt-1">
                                    <h3 className="mb-1.5 text-[17px] font-black text-[var(--ds-blue)]">{b.title}</h3>
                                    <p className="text-[14px] leading-relaxed text-[var(--ds-ink-subtle)]">{b.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Pricing */}
                <section className="ds-root flex justify-center">
                    <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
                        {/* Plans (same copy as the About page) */}
                        <div className="relative flex flex-col rounded-[28px] border-[0.5px] border-[rgba(17,69,122,0.35)] bg-white p-8 shadow-[0_14px_40px_rgba(17,69,122,0.10)]">
                            <h2 className="text-[26px] font-black leading-tight text-[var(--ds-blue)]">מתחילים בחינם. <Highlight>מתקדמים איך שרוצים.</Highlight></h2>
                            <ul className="mt-6 grid gap-4">
                                {[
                                    { name: 'מסלול חינמי', tag: 'מתחילים כאן', text: 'מצטרפים ומפרסמים ללא עלות וללא התחייבות. אין חובה לשלוח מיילים, אבל כל מייל פרסומי או בקשת המלצה שנשלחים דרך המערכת מקדמים את דירוג העסק.' },
                                    { name: 'מסלול פרמיום', text: 'בתשלום חודשי קבוע מקבלים מיקום מועדף בעמוד הבית וחשיפה גבוהה יותר, ללא צורך בפעולות נוספות.' },
                                    { name: 'פרסום בבאנר', text: 'אפשר לרכוש באנר בולט בעמוד הבית בתשלום חודשי, לחשיפה מרבית.' },
                                ].map((p) => (
                                    <li key={p.name} className={p.tag ? 'rounded-[18px] bg-[#fffbeb] p-4 ring-1 ring-[rgba(251,196,3,0.6)]' : 'rounded-[18px] p-4 ring-1 ring-[var(--ds-border-soft)]'}>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-[18px] font-black text-[var(--ds-blue)]">{p.name}</h3>
                                            {p.tag && <span className="rounded-full bg-[var(--ds-yellow)] px-2.5 py-0.5 text-[12px] font-black text-[var(--ds-blue)]">{p.tag}</span>}
                                        </div>
                                        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ds-ink-subtle)]">{p.text}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* CTA card */}
                        <div className="relative isolate flex flex-col items-center justify-center overflow-hidden rounded-[28px] bg-[var(--ds-blue)] p-8 text-center text-white shadow-[0_14px_40px_rgba(17,69,122,0.25)]">
                            <div aria-hidden className="absolute -left-16 -top-16 -z-10 h-56 w-56 rounded-full bg-white/[0.06]" />
                            <div aria-hidden className="absolute -bottom-20 -right-10 -z-10 h-64 w-64 rounded-full bg-[#0b3560]" />
                            <LogoMark className="mb-6 h-20 w-auto" />
                            <h2 className="ds-h1 text-white">מוכנים <Highlight className="text-[var(--ds-blue)]">להתחיל?</Highlight></h2>
                            <p className="mt-3 max-w-[300px] text-[16px] leading-relaxed text-white/75">הצטרפו עכשיו ופרסמו את העסק שלכם בתוך דקות</p>
                            <button
                                type="button"
                                onClick={startJoin}
                                className="ds-btn-clouds ds-btn-clouds--yellow mt-8 inline-flex h-[54px] items-center gap-3 rounded-[var(--ds-r-sm)] bg-[var(--ds-yellow)] px-7 text-[17px] font-black text-[var(--ds-blue)]"
                            >
                                מתחילים לפרסם בחינם
                                <ArrowLeft aria-hidden className="h-5 w-5" />
                            </button>
                            <span className="mt-4 text-[13px] text-white/60">ללא התחייבות</span>
                        </div>
                    </div>
                </section>

                <FaqSection items={[...FAQ_EXPOSURE, ...FAQ_MINISITE, ...FAQ_PLANS]} />

            </div>
        </div>
    );
}