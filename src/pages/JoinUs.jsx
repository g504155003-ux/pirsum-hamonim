import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle, Star, ChevronLeft, ArrowLeft, MapPin, Check, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import JoinUsSeoContent from '@/components/joinus/JoinUsSeoContent';
import { SectionHead, Highlight, LogoMark } from '@/components/ds';
import { NEIGHBORHOOD_TO_CITY } from '@/lib/businessLocationUtils';

const BENEFITS = [
    { icon: 'target', title: 'חשיפה ממוקדת', text: 'הגע לקהל החרדי שמחפש בדיוק את השירות שלך' },
    { icon: 'mail', title: 'פרסום ישיר במייל', text: 'הגענו לאלפי נמענים חרדיים בכל חודש' },
    { icon: 'star', title: 'המלצות אמיתיות', text: 'לקוחות מרוצים ממליצים עליך בפלטפורמה' },
    { icon: 'dashboard', title: 'לוח בקרה מלא', text: 'נהל את הפרסום, עקוב אחרי צפיות והמלצות' },
    { icon: 'price', title: 'מחיר משתלם', text: 'רק 19 ₪ לחודש - פחות מכוס קפה ביום' },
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
            ? `פרסמו את העסק שלכם בתחום ${categoryParam} ב${fullLocationLabel} ב-₪19 לחודש בלבד. חשיפה לקהילה החרדית${parentCity ? ` ב${parentCity}` : ` באזור ${cityParam}`}. 200 הראשונים - 2 חודשים חינם!`
            : categoryParam
                ? `פרסמו את העסק שלכם בתחום ${categoryParam} ב-₪19 לחודש בלבד. 200 הראשונים - 2 חודשים חינם!`
                : 'פרסם את העסק שלך בפלטפורמה המובילה לקהילה החרדית. 200 הראשונים מקבלים 2 חודשים חינם!';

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

    return (
        <div className="min-h-screen bg-slate-50" dir="rtl">
            {/* Hero */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 text-white py-16 md:py-24 relative overflow-hidden">
                <div className="absolute inset-0 opacity-5">
                    <div className="absolute top-10 right-10 w-64 h-64 bg-teal-400 rounded-full blur-3xl" />
                    <div className="absolute bottom-10 left-10 w-96 h-96 bg-amber-400 rounded-full blur-3xl" />
                </div>
                <div className="container mx-auto px-4 max-w-4xl relative z-10 text-center">
                    {(categoryParam || cityParam) && (
                        <div className="flex items-center justify-center gap-2 mb-6 flex-wrap">
                            <Link to={createPageUrl("Home")} className="text-slate-400 hover:text-white text-sm transition-colors">דף הבית</Link>
                            <ChevronLeft className="w-4 h-4 text-slate-500" />
                            {categoryParam && cityParam && (
                                <>
                                    <Link to={`/c/${encodeURIComponent(categoryCitySlug)}`} className="text-slate-300 hover:text-white text-sm transition-colors">
                                        {categoryParam} ב{cityParam}{parentCity ? `, ${parentCity}` : ''}
                                    </Link>
                                    <ChevronLeft className="w-4 h-4 text-slate-500" />
                                </>
                            )}
                            <span className="text-white text-sm">הצטרף אלינו</span>
                        </div>
                    )}

                    <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 rounded-full px-4 py-2 text-amber-300 text-sm font-bold mb-6">
                        🎁 מבצע השקה: הצטרפו לפרסם את העסק אצלנו וקבלו - 3 חודשים חינם!
                    </div>

                    <h1 className="text-4xl md:text-6xl font-black mb-6 leading-tight">
                        {categoryParam && cityParam
                            ? <><span>פרסם את העסק שלך בתחום</span><br /><span className="text-teal-400">{categoryParam}</span> <span className="text-white">ב{cityParam}{parentCity ? `, ${parentCity}` : ''}</span></>
                            : categoryParam
                                ? <><span>פרסם את העסק שלך בתחום</span><br /><span className="text-teal-400">{categoryParam}</span></>
                                : <><span>הצטרף לפלטפורמה</span><br /><span className="text-teal-400">המובילה לקהילה</span></>
                        }
                    </h1>
                    {categoryParam && cityParam && (
                        <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-white text-sm mb-6">
                            <MapPin className="w-4 h-4 text-teal-300" />
                            <span>
                                {parentCity
                                    ? `פרסום ממוקד לתושבי שכונת ${cityParam} וכל ${parentCity}`
                                    : `פרסום ממוקד לתושבי ${cityParam}`}
                            </span>
                        </div>
                    )}
                    <p className="text-slate-300 text-lg md:text-xl leading-relaxed max-w-2xl mx-auto mb-8">
                        {stats.businesses > 0
                            ? `הצטרף ל-${stats.businesses}+ עסקים שכבר מפרסמים ומגיעים לאלפי לקוחות חרדיים בכל חודש`
                            : 'הגע לאלפי לקוחות חרדיים שמחפשים בדיוק את השירות שלך'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-4 mb-10">
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle className="w-4 h-4 text-teal-400" /> ללא התחייבות
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle className="w-4 h-4 text-teal-400" /> הקמה תוך דקות
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle className="w-4 h-4 text-teal-400" /> רק 19 ₪ לחודש
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-8">
                        <div className="text-center">
                            <div className="text-3xl font-black text-white">{stats.businesses}+</div>
                            <div className="text-slate-400 text-sm">עסקים פעילים</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-black text-white">{stats.categories}+</div>
                            <div className="text-slate-400 text-sm">קטגוריות</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-black text-white">₪19</div>
                            <div className="text-slate-400 text-sm">לחודש בלבד</div>
                        </div>
                    </div>
                </div>
            </div>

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
                    <div className="grid w-full max-w-[880px] grid-cols-1 gap-6 md:grid-cols-2">
                        {/* Plan card */}
                        <div className="relative flex flex-col rounded-[28px] border-[0.5px] border-[rgba(17,69,122,0.35)] bg-white p-8 shadow-[0_14px_40px_rgba(17,69,122,0.10)]">
                            <span className="self-start rounded-full bg-[var(--ds-surface-blue)] px-3 py-1 text-[13px] font-bold text-[var(--ds-blue)]">מסלול עסק בקהילה</span>
                            <div className="mt-5 flex items-end gap-2 text-[var(--ds-blue)]">
                                <span className="text-[64px] font-black leading-[0.9]">₪19</span>
                                <span className="pb-1 text-[16px] font-bold text-[var(--ds-ink-subtle)]">/ לחודש</span>
                            </div>
                            <div className="mt-2 text-[14px] text-[var(--ds-ink-subtle)]">
                                ₪228 לשנה · במקום <span className="line-through opacity-70">₪558</span>
                            </div>
                            <div className="my-6 h-px bg-[var(--ds-border)]" />
                            <ul className="grid gap-3">
                                {['דף עסק מקצועי', 'פרסום במייל לאלפי לקוחות', 'ניהול המלצות', 'לוח בקרה מלא', 'תמיכה אישית', 'ללא התחייבות'].map((f, i) => (
                                    <li key={i} className="flex items-center gap-3 text-[15px] text-[var(--ds-ink)]">
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ds-green)]/15">
                                            <Check className="h-3.5 w-3.5 text-[var(--ds-green)]" strokeWidth={3} />
                                        </span>
                                        {f}
                                    </li>
                                ))}
                            </ul>
                            {/* Yellow trapezoid strip with the brand's green dot */}
                            <div className="relative isolate mt-8 flex h-[58px] items-center justify-center gap-2 text-[18px] font-black text-[var(--ds-blue)]">
                                <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 300 58" preserveAspectRatio="none">
                                    <path d="M22,0 H278 Q284,0 286,6 L299,52 Q300,58 294,58 H6 Q0,58 1,52 L14,6 Q16,0 22,0Z" fill="var(--ds-yellow)" />
                                </svg>
                                <span aria-hidden className="ds-hl__dot ds-hl__dot--pulse" style={{ left: 18, top: 2, fontSize: 22 }} />
                                <Gift className="h-5 w-5" strokeWidth={2.5} />
                                3 חודשים חינם!
                            </div>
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
                                onClick={async () => {
                                    const isAuth = await base44.auth.isAuthenticated();
                                    if (isAuth) {
                                        navigate(createPageUrl("Dashboard") + "?action=new");
                                    } else {
                                        base44.auth.redirectToLogin(window.location.origin + createPageUrl("Dashboard") + "?action=new");
                                    }
                                }}
                                className="ds-btn-clouds ds-btn-clouds--yellow mt-8 inline-flex h-[54px] items-center gap-3 rounded-[var(--ds-r-sm)] bg-[var(--ds-yellow)] px-7 text-[17px] font-black text-[var(--ds-blue)]"
                            >
                                התחילו עכשיו - 3 חודשים חינם
                                <ArrowLeft aria-hidden className="h-5 w-5" />
                            </button>
                            <span className="mt-4 text-[13px] text-white/60">ללא התחייבות</span>
                        </div>
                    </div>
                </section>

            </div>
        </div>
    );
}