import React, { useState, useEffect, useRef } from 'react';
import { Search, ArrowLeft, MapPin, Loader2, Hash, Tag, Sparkles, Store } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { createBusinessUrl } from '@/components/business/businessSlug';

import HeroCarousel from './HeroCarousel';
import DoubleFeaturedBanners from './DoubleFeaturedBanners';
import NewsletterBanner from './NewsletterBanner';

export default function HeroSection() {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [debounced, setDebounced] = useState("");
    const [placeholder, setPlaceholder] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [loopNum, setLoopNum] = useState(0);
    const wrapperRef = useRef(null);

    // מצב תצוגת הריבוע ב-Hero — 'join' (ברירת מחדל) או 'carousel'
    const { data: heroBoxModeSettings = [] } = useQuery({
        queryKey: ['heroBoxModeSetting'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'hero_box_mode' }),
        staleTime: 1000 * 60 * 5,
    });
    const heroBoxMode = heroBoxModeSettings?.[0]?.value === 'carousel' ? 'carousel' : 'join';

    // האם להציג ריבוע "בעל עסק?" במקום שורת החיפוש
    const { data: heroJoinBoxSettings = [] } = useQuery({
        queryKey: ['heroJoinBoxEnabled'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'hero_join_box_enabled' }),
        staleTime: 1000 * 60 * 5,
    });
    const heroJoinBoxEnabled = heroJoinBoxSettings?.[0]?.is_enabled === true;

    // באנר ניוזלטר
    const { data: newsletterSettings = [] } = useQuery({
        queryKey: ['newsletterBannerEnabled'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'newsletter_banner_enabled' }),
        staleTime: 1000 * 60 * 2,
    });
    const newsletterBannerEnabled = newsletterSettings?.[0]?.is_enabled === true;

    const { data: newsletterConfigSettings = [] } = useQuery({
        queryKey: ['newsletterBannerConfig'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'newsletter_banner_config' }),
        staleTime: 1000 * 60 * 5,
        enabled: newsletterBannerEnabled,
    });
    const newsletterConfig = (() => {
        try {
            return newsletterConfigSettings?.[0]?.value ? JSON.parse(newsletterConfigSettings[0].value) : null;
        } catch { return null; }
    })();

    const examples = ["אינסטלטור", "גרפיקאית", "יועץ משכנתאות", "מפתח אתרים", "צלם אירועים"];
    const PREFIX = "מה מחפשים? (לדוגמה: ";

    // Typing Effect — לולאה רציפה ללא הפסקה בין 5 כיתובים
    useEffect(() => {
        const fullText = PREFIX + examples[loopNum % examples.length] + ")";

        // הכיתוב הוקלד במלואו — הפסקה קצרה ואז מחיקה
        if (!isDeleting && placeholder === fullText) {
            const pause = setTimeout(() => setIsDeleting(true), 2000);
            return () => clearTimeout(pause);
        }

        // הכיתוב נמחק במלואו — מעבר לכיתוב הבא
        if (isDeleting && placeholder === "") {
            setIsDeleting(false);
            setLoopNum((n) => n + 1);
            return;
        }

        const timer = setTimeout(() => {
            setPlaceholder(isDeleting
                ? fullText.substring(0, placeholder.length - 1)
                : fullText.substring(0, placeholder.length + 1)
            );
        }, isDeleting ? 30 : 100);
        return () => clearTimeout(timer);
    }, [placeholder, isDeleting, loopNum]);

    // Close suggestions on click outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    // debounce — כמו בשורת החיפוש בשורת הסינון
    useEffect(() => {
        const t = setTimeout(() => setDebounced(searchTerm), 250);
        return () => clearTimeout(t);
    }, [searchTerm]);

    useEffect(() => {
        setIsOpen(searchTerm.trim().length >= 1);
    }, [searchTerm]);

    const { data, isFetching } = useQuery({
        queryKey: ['searchSuggestions', debounced],
        queryFn: async () => {
            const res = await base44.functions.invoke('getSearchSuggestions', { query: debounced });
            return res?.data || { dbTerms: [], semanticSuggestions: [] };
        },
        enabled: debounced.trim().length >= 1,
        staleTime: 1000 * 60 * 2,
        keepPreviousData: true,
    });

    const dbTerms = data?.dbTerms || [];
    const semantic = data?.semanticSuggestions || [];
    const hasAny = dbTerms.length > 0 || semantic.length > 0;

    const goToSearch = (term) => {
        setIsOpen(false);
        navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(term)}`);
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) goToSearch(searchTerm.trim());
    };

    const selectSuggestion = (item) => {
        setIsOpen(false);
        if (item.type === 'עסק' && item.id) {
            navigate(createBusinessUrl(item.id, item.label));
            return;
        }
        setSearchTerm(item.label);
        goToSearch(item.label);
    };

    const typeIcon = { 'עסק': Store, 'קטגוריה': Tag, 'עיר': MapPin, 'מילת מפתח': Hash, 'הצעה חכמה': Sparkles };

    const renderItem = (item, key) => {
        const Icon = typeIcon[item.type] || Search;
        const isSmart = item.type === 'הצעה חכמה';
        return (
            <div
                key={key}
                onClick={() => selectSuggestion(item)}
                className={`px-4 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center gap-3 transition-colors border-b border-slate-50 last:border-0 ${isSmart ? 'bg-teal-50/40' : ''}`}
            >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${isSmart ? 'bg-teal-100 text-teal-600' : 'bg-slate-100 text-slate-500'}`}>
                    <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className={`text-sm font-semibold truncate ${isSmart ? 'text-teal-700' : 'text-slate-800'}`}>{item.label}</div>
                </div>
                <span className="text-[10px] text-slate-400 flex-shrink-0">{item.type}</span>
            </div>
        );
    };

    return (
        <section className="relative bg-white pt-2 md:pt-4 pb-6 sm:pb-8 md:pb-10 px-0 text-center border-b border-slate-100">
            {/* Background Decoration */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] bg-teal-50/50 rounded-full blur-3xl opacity-60" />
                <div className="absolute top-[40%] -left-[10%] w-[40%] h-[40%] bg-slate-50 rounded-full blur-3xl opacity-80" />
            </div>

            {/* Featured Banners — DoubleFeaturedBanners כולל תמיכה ב-hide_business_text */}
            <div className="w-full px-0 relative z-10 mb-3 sm:mb-4 md:mb-6">
                <DoubleFeaturedBanners />
            </div>

            {/* שורת החיפוש — מוצגת בין הבאנרים לכותרת */}
            {!newsletterBannerEnabled && !heroJoinBoxEnabled && (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="max-w-2xl mx-auto mt-4 sm:mt-6 md:mt-8 mb-8 sm:mb-10 md:mb-12 relative z-20"
                    ref={wrapperRef}
                >
                    <form onSubmit={handleSearch} className="relative group">
                        <div className="absolute inset-y-0 right-3 md:right-4 flex items-center pointer-events-none z-10">
                            <Search className="h-5 w-5 md:h-6 md:w-6 text-slate-400 group-focus-within:text-teal-600 transition-colors duration-300" />
                        </div>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onFocus={() => {
                                if (searchTerm.trim().length >= 1) setIsOpen(true);
                            }}
                            placeholder={placeholder}
                            className="w-full h-12 sm:h-14 md:h-16 pl-20 sm:pl-24 md:pl-32 pr-10 md:pr-14 rounded-full border-2 border-teal-200 bg-white/95 backdrop-blur-xl text-slate-900 text-sm sm:text-base md:text-lg font-medium shadow-xl shadow-teal-500/20 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/20 outline-none transition-all duration-300 placeholder:text-slate-500 placeholder:opacity-100 appearance-none"
                        />
                        <button 
                            type="submit"
                            className="absolute left-1.5 top-1.5 bottom-1.5 bg-gradient-to-l from-teal-600 to-teal-500 hover:from-teal-700 hover:to-teal-600 text-white px-4 sm:px-6 md:px-8 rounded-full font-black text-sm md:text-base transition-all duration-300 shadow-lg shadow-teal-600/30 hover:shadow-teal-500/50 hover:scale-[1.02] active:scale-[0.98]"
                        >
                            חפש
                        </button>
                    </form>

                    {/* Live Suggestions Dropdown — כמו בשורת הסינון */}
                    <AnimatePresence>
                        {isOpen && searchTerm.trim().length >= 1 && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden text-right z-[100]"
                            >
                                {isFetching && !hasAny ? (
                                    <div className="p-4 flex justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>
                                ) : hasAny ? (
                                    <div className="py-1 max-h-[340px] overflow-y-auto">
                                        {dbTerms.map((t, i) => renderItem(t, 'db' + i))}
                                        {semantic.length > 0 && (
                                            <div className="px-4 pt-2 pb-1 text-[10px] font-bold text-teal-600 bg-teal-50/30 flex items-center gap-1">
                                                <Sparkles className="w-3 h-3" /> הצעות חכמות
                                            </div>
                                        )}
                                        {semantic.map((t, i) => renderItem(t, 'sem' + i))}
                                        <button
                                            onClick={handleSearch}
                                            className="w-full px-4 py-2.5 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors border-t border-slate-100 flex items-center justify-center gap-1.5"
                                        >
                                            <Search className="w-3.5 h-3.5" />
                                            חפש את "{searchTerm.trim()}"
                                        </button>
                                    </div>
                                ) : (
                                    <div className="p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors" onClick={handleSearch}>
                                        <div className="text-sm font-medium text-slate-700 mb-1">אין הצעות — חפש את "{searchTerm.trim()}"</div>
                                        <div className="text-[10px] text-slate-400">Enter לחיפוש מלא</div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Decorative shadow for the input */}
                    <div className="absolute -inset-1.5 bg-gradient-to-r from-teal-500/30 to-emerald-500/30 rounded-3xl blur-xl -z-10 opacity-70 group-hover:opacity-100 transition-opacity duration-500" />
                </motion.div>
            )}

            <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-7 md:space-y-8 relative z-30">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                >
                    <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-black text-slate-900 leading-[1.15] md:leading-[1.1] tracking-tight relative inline-block">
                        כל העסקים ובעלי המקצוע של הקהילה <br className="hidden md:block"/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-teal-500">
                            במקום אחד
                        </span>
                        <span className="text-teal-600 text-4xl sm:text-5xl md:text-7xl">.</span>
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ delay: 0.5, duration: 0.8 }}
                            className="absolute -bottom-3 md:-bottom-4 right-0 h-1.5 md:h-2 bg-gradient-to-r from-teal-500 to-transparent rounded-full"
                        />
                    </h1>
                </motion.div>

                <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
                    className="text-base sm:text-lg md:text-xl text-slate-500 max-w-2xl mx-auto font-medium leading-relaxed"
                >
                    חיפוש מהיר, אמין ויעיל של עסקים ובעלי מקצוע איכותיים מהמגזר,
                    <br className="hidden sm:block" />
                    עם המלצות אמיתיות מהקהילה.
                </motion.p>

                {newsletterBannerEnabled ? (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="mt-8 sm:mt-10 md:mt-12"
                    >
                        <NewsletterBanner config={newsletterConfig} />
                    </motion.div>
                ) : heroJoinBoxEnabled ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="max-w-3xl mx-auto mt-8 sm:mt-10 md:mt-12"
                    >
                        <Link to={createPageUrl("Dashboard")} className="block group relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-[1px] shadow-2xl transition-transform hover:scale-[1.01]">
                            <div className="absolute inset-0 bg-gradient-to-r from-amber-200/20 via-teal-500/20 to-amber-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                            <div className="relative flex flex-row items-center gap-3 sm:gap-6 bg-slate-900/95 backdrop-blur-sm p-3 sm:p-6 rounded-2xl h-full">
                                <div className="flex-shrink-0 relative">
                                    <div className="absolute inset-0 bg-teal-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                                    <div className="relative w-10 h-10 sm:w-16 sm:h-16 bg-gradient-to-br from-teal-500 to-teal-700 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg text-xl sm:text-3xl group-hover:scale-110 transition-transform duration-300">
                                        🎁
                                    </div>
                                </div>
                                <div className="text-right flex-grow space-y-0.5 sm:space-y-2 min-w-0">
                                    <div className="flex flex-wrap items-center justify-start gap-2 sm:gap-3">
                                        <h3 className="text-base sm:text-xl md:text-2xl font-bold text-white">
                                            בעל עסק? הצטרף אלינו!
                                        </h3>
                                        <span className="bg-amber-400 text-amber-950 text-[10px] sm:text-xs font-black px-2 py-0.5 rounded shadow-sm animate-pulse">
                                            מבצע השקה
                                        </span>
                                    </div>
                                    <p className="text-xs sm:text-base text-slate-300">
                                        <span className="text-amber-300 font-bold text-sm sm:text-lg">3 חודשים חינם!</span>
                                        <span className="opacity-90 mr-1">ללא התחייבות!</span>
                                    </p>
                                </div>
                                <div className="hidden sm:flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full border border-slate-700 group-hover:border-teal-500/50 group-hover:bg-teal-500/10 transition-all flex-shrink-0">
                                    <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-teal-400 transition-colors" />
                                </div>
                            </div>
                        </Link>
                    </motion.div>
                ) : null}

                {heroBoxMode !== 'carousel' && !heroJoinBoxEnabled && (
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="max-w-3xl mx-auto mt-8 sm:mt-10"
                >
                    <Link to={createPageUrl("Dashboard")} className="block group relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-[1px] shadow-2xl transition-transform hover:scale-[1.01]">
                        <div className="absolute inset-0 bg-gradient-to-r from-amber-200/20 via-teal-500/20 to-amber-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 animate-gradient-xy" />

                        <div className="relative flex flex-col sm:flex-row items-center gap-4 sm:gap-6 bg-slate-900/95 backdrop-blur-sm p-4 sm:p-6 rounded-2xl h-full">
                            <div className="flex-shrink-0 relative">
                                <div className="absolute inset-0 bg-teal-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                                <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-teal-500 to-teal-700 rounded-2xl flex items-center justify-center shadow-lg text-2xl sm:text-3xl group-hover:scale-110 transition-transform duration-300">
                                    🎁
                                </div>
                            </div>

                            <div className="text-center sm:text-right flex-grow space-y-1.5 sm:space-y-2 min-w-0">
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
                                    <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-white">
                                        בעל עסק? הצטרף אלינו!
                                    </h3>
                                    <span className="bg-amber-400 text-amber-950 text-[10px] sm:text-xs font-black px-2 py-0.5 rounded shadow-sm animate-pulse">
                                        מבצע השקה
                                    </span>
                                </div>

                                <p className="text-sm sm:text-base text-slate-300">
                                    <span className="text-amber-300 font-bold text-base sm:text-lg">3 חודשים חינם!</span>
                                    <br />
                                    <span className="opacity-90">ללא התחייבות להמשיך! </span>
                                    <span className="inline-flex items-center gap-1 text-teal-400 font-bold hover:text-teal-300 underline decoration-teal-400/30 underline-offset-4 transition-colors">
                                        איך זה עובד?
                                    </span>
                                </p>
                            </div>

                            <div className="hidden sm:flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full border border-slate-700 group-hover:border-teal-500/50 group-hover:bg-teal-500/10 transition-all flex-shrink-0">
                                <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-teal-400 transition-colors" />
                            </div>
                        </div>
                    </Link>
                </motion.div>
                )}

            </div>

            {/* קרוסלה ברוחב מלא — מחוץ למיכל ה-max-w-4xl */}
            {heroBoxMode === 'carousel' && (
                <div className="w-full relative z-10">
                    <HeroCarousel />
                </div>
            )}
        </section>
    );
}