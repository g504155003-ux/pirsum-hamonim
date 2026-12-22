import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getIconByKey } from '@/lib/iconMap';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
import { sortBusinessesImagesFirst } from '@/lib/promotionUtils';
import BusinessCard from '@/components/BusinessCard';
import PlaceFieldCommunityFilter, { EMPTY_FILTER, matchFilter, businessCities, areaOptions } from '@/components/PlaceFieldCommunityFilter';
import { Loader2, ChevronLeft, Home as HomeIcon, ArrowLeft } from 'lucide-react';
import CategorySideMenu from '@/components/categories/CategorySideMenu';

const toSlug = (name) => name.trim().replace(/\s+/g, '-');

export default function CategoryBrowse() {
    const { superSlug, subSlug } = useParams();
    const [superCategory, setSuperCategory] = useState(null);
    const [businesses, setBusinesses] = useState([]);
    const [allSupers, setAllSupers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [f, setF] = useState(EMPTY_FILTER);
    useEffect(() => setF(EMPTY_FILTER), [superSlug, subSlug]);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            setNotFound(false);
            setBusinesses([]);
            setSuperCategory(null);

            try {
                const supers = await base44.entities.SuperCategory.list('order', 100);
                setAllSupers(supers || []);

                const found = (supers || []).find(s => toSlug(s.name) === superSlug);
                if (!found) {
                    setNotFound(true);
                    setIsLoading(false);
                    return;
                }
                setSuperCategory(found);

                const subName = subSlug ? decodeURIComponent(subSlug).replace(/-/g, ' ') : null;
                const validSub = subName && (found.sub_categories || []).some(sub => sub.name === subName);
                const effectiveSubName = validSub ? subName : null;

                const allBusinesses = await base44.entities.Business.filter({ is_active: true, main_category: found.name }, undefined, 500);
                let filtered = allBusinesses.filter(b => isBusinessSubscriptionActive(b));
                if (effectiveSubName) {
                    filtered = filtered.filter(b => b.sub_category === effectiveSubName || (b.categories || []).includes(effectiveSubName));
                }
                setBusinesses(sortBusinessesImagesFirst(filtered));

                const siteUrl = 'https://pirsum-hamonim.com';
                const canonicalPath = effectiveSubName
                    ? `/category/${superSlug}/${encodeURIComponent(toSlug(effectiveSubName))}`
                    : `/category/${superSlug}`;

                const pageTitle = effectiveSubName
                    ? `${effectiveSubName} תחת ${found.name} - עסקים חרדיים מומלצים | פרסום המונים`
                    : `${found.name} - עסקים חרדיים מומלצים | פרסום המונים`;

                const pageDescription = effectiveSubName
                    ? `מצאו עסקים חרדיים מומלצים בתחום ${effectiveSubName} תחת ${found.name}. רשימה מלאה של עסקים, בעלי מקצוע ונותני שירות בקהילה החרדית. צרו קשר ישירות עם העסקים המובילים.`
                    : `מצאו עסקים חרדיים מומלצים בתחום ${found.name}. רשימה מלאה של עסקים, בעלי מקצוע ונותני שירות בקהילה החרדית. צרו קשר ישירות עם העסקים המובילים.`;

                document.title = pageTitle;

                const setMeta = (name, content, property = false) => {
                    const attr = property ? 'property' : 'name';
                    let tag = document.querySelector(`meta[${attr}="${name}"]`);
                    if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attr, name); document.head.appendChild(tag); }
                    tag.content = content;
                };
                const setLink = (rel, href) => {
                    let tag = document.querySelector(`link[rel="${rel}"]`);
                    if (!tag) { tag = document.createElement('link'); tag.rel = rel; document.head.appendChild(tag); }
                    tag.href = href;
                };

                setMeta('description', pageDescription);
                setMeta('keywords', `${found.name}, ${effectiveSubName || ''}, עסקים חרדיים, בעלי מקצוע, ${found.name} בקהילה החרדית`);
                setMeta('robots', 'index, follow');
                setMeta('og:title', pageTitle, true);
                setMeta('og:description', pageDescription, true);
                setMeta('og:type', 'website', true);
                setMeta('og:url', siteUrl + canonicalPath, true);
                setMeta('og:locale', 'he_IL', true);
                setMeta('og:site_name', 'פרסום המונים', true);
                setLink('canonical', siteUrl + canonicalPath);
            } catch (e) {
                console.error('CategoryBrowse error:', e);
                setNotFound(true);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [superSlug, subSlug]);

    const Icon = superCategory ? getIconByKey(superCategory.icon) : null;
    // באזור | בתחום (the sub-categories, on the main category page only) | בקהילה
    const areas = useMemo(() => areaOptions(businesses), [businesses]);
    const subNames = useMemo(() => (superCategory?.sub_categories || []).map(x => x.name), [superCategory]);
    const subsOf = (b) => [...new Set([b.sub_category, ...(b.categories || []).filter(c => subNames.includes(c))].filter(Boolean))];
    const fields = useMemo(() => subSlug ? [] : [...new Set(businesses.flatMap(subsOf))].sort((a, b) => a.localeCompare(b, 'he')), [businesses, subSlug, subNames]); // eslint-disable-line react-hooks/exhaustive-deps
    const shown = useMemo(() => businesses.filter(b => matchFilter({ cities: businessCities(b), fields: subsOf(b), communities: b.communities }, f)), [businesses, f, subNames]); // eslint-disable-line react-hooks/exhaustive-deps
    const subName = subSlug ? decodeURIComponent(subSlug).replace(/-/g, ' ') : null;

    if (isLoading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center" dir="rtl">
                <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
            </div>
        );
    }

    if (notFound || !superCategory) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4" dir="rtl">
                <p className="text-2xl font-bold text-slate-700">הקטגוריה לא נמצאה</p>
                <Link to="/" className="text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
                    <HomeIcon className="w-4 h-4" /> חזרה לעמוד הבית
                </Link>
            </div>
        );
    }

    const validSub = subName && (superCategory.sub_categories || []).some(sub => sub.name === subName);

    return (
        <div dir="rtl" className="min-h-screen bg-[#F8F9FA]">
            {/* Breadcrumb */}
            <nav className="bg-white border-b border-slate-100 py-3">
                <div className="container mx-auto px-4 flex items-center gap-2 text-sm text-slate-500">
                    <Link to="/" className="hover:text-teal-600 flex items-center gap-1">
                        <HomeIcon className="w-3.5 h-3.5" /> עמוד הבית
                    </Link>
                    <ChevronLeft className="w-3 h-3" />
                    {validSub ? (
                        <>
                            <Link to={`/category/${superSlug}`} className="hover:text-teal-600">
                                {superCategory.name}
                            </Link>
                            <ChevronLeft className="w-3 h-3" />
                            <span className="text-slate-800 font-medium">{subName}</span>
                        </>
                    ) : (
                        <span className="text-slate-800 font-medium">{superCategory.name}</span>
                    )}
                </div>
            </nav>

            {/* Header: light-yellow band naming the category */}
            <div className="ds-root border-b border-[rgba(251,196,3,0.35)] bg-[#fef3cd]">
                <div className="container mx-auto flex flex-wrap items-center gap-4 px-4 py-7 md:py-9">
                    {Icon && (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-white shadow-[0_4px_14px_rgba(17,69,122,0.08)] md:h-16 md:w-16">
                            <Icon className="h-7 w-7 text-[var(--ds-blue)] md:h-8 md:w-8" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <h1 className="text-[28px] font-black leading-tight text-[var(--ds-blue)] md:text-[38px]">
                            {validSub ? subName : superCategory.name}
                        </h1>
                        <p className="mt-1 text-[14px] text-[var(--ds-ink-subtle)]">
                            {validSub ? `תחת: ${superCategory.name}` : 'כל העסקים בתחום זה'}
                        </p>
                    </div>
                    <div className="flex items-baseline gap-1.5 sm:ms-auto rounded-full bg-white px-4 py-2 shadow-[0_4px_14px_rgba(17,69,122,0.08)]">
                        <span className="text-[22px] font-black text-[var(--ds-blue)]">{businesses.length}</span>
                        <span className="text-[14px] text-[var(--ds-ink-subtle)]">עסקים</span>
                    </div>
                </div>
            </div>

            {/* Sub-category chips (only on SuperCategory page) */}
            {!validSub && (superCategory.sub_categories || []).length > 0 && (
                <div className="bg-white border-b border-slate-100 py-4">
                    <div className="container mx-auto px-4">
                        <p className="text-xs text-slate-400 font-bold mb-2">תתי קטגוריות:</p>
                        <div className="flex flex-wrap gap-2">
                            {superCategory.sub_categories.map((sub, i) => (
                                <Link
                                    key={i}
                                    to={`/category/${superSlug}/${encodeURIComponent(toSlug(sub.name))}`}
                                    className="px-4 py-2 rounded-full bg-slate-50 hover:bg-teal-50 text-slate-600 hover:text-teal-700 text-sm font-medium border border-slate-200 hover:border-teal-200 transition-all"
                                >
                                    {sub.name}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Business Grid */}
            <div className="container mx-auto flex items-start gap-8 px-4 py-8">
                <CategorySideMenu />
                <div className="min-w-0 flex-1">
                {businesses.length > 0 && (
                    <div className="ds-root mb-6 flex flex-wrap items-center gap-2">
                        <PlaceFieldCommunityFilter areas={areas} fields={fields} value={f} onChange={setF} />
                    </div>
                )}
                {businesses.length > 0 && !shown.length ? (
                    <div className="ds-root flex flex-col items-center gap-3 rounded-2xl bg-white py-12 text-center">
                        <p className="text-[16px] font-semibold text-[var(--ds-blue)]">אין עסקים שמתאימים לסינון הזה.</p>
                        <button type="button" onClick={() => setF(EMPTY_FILTER)} className="text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4">ניקוי הסינון</button>
                    </div>
                ) : businesses.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {shown.map(business => (
                            <BusinessCard key={business.id} business={business} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16">
                        <p className="text-slate-400 text-lg">אין עסקים בקטגוריה זו כרגע</p>
                        <Link to="/" className="inline-flex items-center gap-1 mt-4 text-teal-600 hover:text-teal-700 font-medium">
                            <ArrowLeft className="w-4 h-4" /> חזרה לעמוד הבית
                        </Link>
                    </div>
                )}
                </div>
            </div>

            {/* SEO Content */}
            <div className="bg-white border-t border-slate-100 py-8">
                <div className="container mx-auto px-4 max-w-3xl text-right">
                    <h2 className="text-xl font-bold text-slate-800 mb-3">
                        {validSub ? `${subName} תחת ${superCategory.name} בקהילה החרדית` : `${superCategory.name} בקהילה החרדית`}
                    </h2>
                    <p className="text-slate-600 leading-relaxed text-sm">
                        {validSub
                            ? `ברוכים הבאים למדריך העסקים החרדי בתחום ${subName} תחת ${superCategory.name}. בדף זה תמצאו רשימה מלאה של עסקים, בעלי מקצוע ונותני שירות הפועלים בקהילה החרדית בכל רחבי הארץ. כל עסק ברשימה זו נבדק ואושר, ותוכלו ליצור עמו קשר ישירות דרך האתר. אנו מעודדים את בעלי העסקים בתחום ${subName} להצטרף לפלטפורמה ולפרסם את עסקיהם בפני אלפי גולשים מהקהילה החרדית.`
                            : `ברוכים הבאים למדריך העסקים החרדי בתחום ${superCategory.name}. בדף זה תמצאו רשימה מלאה של עסקים, בעלי מקצוע ונותני שירות הפועלים בקהילה החרדית בכל רחבי הארץ. כל עסק ברשימה זו נבדק ואושר, ותוכלו ליצור עמו קשר ישירות דרך האתר. בחרו תת-קטגוריה רלוונטית כדי למצוא בדיוק את סוג השירות שאתם מחפשים, או צרו קשר ישירות עם אחד העסקים המפורטים למטה.`}
                    </p>

                    {/* Other SuperCategories */}
                    {allSupers.length > 1 && (
                        <div className="mt-6 pt-6 border-t border-slate-100">
                            <p className="text-sm font-bold text-slate-700 mb-2">קטגוריות נוספות:</p>
                            <div className="flex flex-wrap gap-2">
                                {allSupers.filter(s => s.name !== superCategory.name).map(sc => {
                                    const ScIcon = getIconByKey(sc.icon);
                                    return (
                                        <Link
                                            key={sc.id}
                                            to={`/category/${toSlug(sc.name)}`}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-teal-50 text-slate-600 hover:text-teal-700 text-sm border border-slate-200 hover:border-teal-200 transition-all"
                                        >
                                            <ScIcon className="w-3.5 h-3.5" />
                                            {sc.name}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}