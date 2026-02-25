import React, { useState, useEffect, useRef } from 'react';
import { Search, ArrowLeft, MapPin, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';

// ─── Featured Banner Card ────────────────────────────────────────────────────
function FeaturedBannerCard({ business }) {
    const images = business.image_urls?.filter(Boolean) || [];
    const [currentImg, setCurrentImg] = useState(0);
    const [entered, setEntered] = useState(false);
    const [showDescription, setShowDescription] = useState(false);

    useEffect(() => {
        if (images.length <= 1) return;
        const t = setInterval(() => setCurrentImg(p => (p + 1) % images.length), 3500);
        return () => clearInterval(t);
    }, [images.length]);

    useEffect(() => {
        const t = setTimeout(() => setEntered(true), 80);
        return () => clearTimeout(t);
    }, []);

    // Mobile: toggle between name and description every 3 seconds
    useEffect(() => {
        const t = setInterval(() => setShowDescription(p => !p), 3000);
        return () => clearInterval(t);
    }, []);

    const v = {
        hidden: { opacity: 0, y: 16 },
        visible: (d) => ({ opacity: 1, y: 0, transition: { delay: d, duration: 0.5, ease: "easeOut" } }),
    };

    const wordVariants = {
        hidden: {},
        visible: (d) => ({ transition: { staggerChildren: 0.06, delayChildren: d } }),
    };

    const charVariants = {
        hidden: { opacity: 0, y: 10 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
    };

    const businessUrl = createPageUrl('Business') + `?id=${business.id}&name=${encodeURIComponent((business.name || '').replace(/\s+/g, '-'))}`;

    return (
        <Link to={businessUrl} className="relative rounded-2xl overflow-hidden shadow-md group flex flex-row-reverse h-16 md:h-full cursor-pointer">
            {/* Image - fixed width on the right */}
            <div className="relative w-2/5 flex-shrink-0 overflow-hidden">
                <AnimatePresence mode="wait">
                    {images[currentImg] ? (
                        <motion.img
                            key={currentImg}
                            src={images[currentImg]}
                            alt={business.name}
                            initial={{ opacity: 0, scale: 1.06 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.85 }}
                            className="absolute inset-0 w-full h-full object-cover md:object-contain bg-slate-900"
                        />
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
                    )}
                </AnimatePresence>
            </div>

            {/* Text content - on the left */}
            <div className="flex-grow bg-slate-900 flex flex-col justify-between p-2 md:p-4 md:gap-2 overflow-hidden">
                <motion.span custom={0.1} variants={v} initial="hidden" animate={entered ? "visible" : "hidden"}
                    className="hidden md:block text-[11px] font-bold text-teal-300 bg-teal-900/60 px-2 py-0.5 rounded-full w-fit">
                    ✨ עסק מומלץ
                </motion.span>

                {/* Mobile: toggle name/description with fixed height */}
                <div className="md:hidden flex-1 flex items-center overflow-hidden min-h-0">
                    <AnimatePresence mode="wait">
                        {!showDescription ? (
                            <motion.h3
                                key="name"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.3 }}
                                className="text-white text-xs font-black leading-tight line-clamp-2"
                            >
                                {business.name}
                            </motion.h3>
                        ) : (
                            <motion.p
                                key="desc"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.3 }}
                                className="text-white/80 text-[10px] line-clamp-2 leading-tight"
                            >
                                {business.description}
                            </motion.p>
                        )}
                    </AnimatePresence>
                </div>

                {/* Desktop: toggle name/description */}
                <div className="hidden md:block overflow-hidden flex-1 flex items-center">
                    <AnimatePresence mode="wait">
                        {!showDescription ? (
                            <motion.h3
                                key="name-desktop"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.3 }}
                                className="text-white text-lg font-black leading-tight"
                            >
                                {business.name}
                            </motion.h3>
                        ) : (
                            <motion.p
                                key="desc-desktop"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.3 }}
                                className="text-white/70 text-sm line-clamp-3 leading-relaxed"
                            >
                                {business.description}
                            </motion.p>
                        )}
                    </AnimatePresence>
                </div>

                <motion.div custom={1.2} variants={v} initial="hidden" animate={entered ? "visible" : "hidden"} className="flex-shrink-0 mt-auto md:mt-0">
                    <motion.div
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.95 }}
                        className="inline-block"
                    >
                        <Link
                            to={createPageUrl('Business') + `?id=${business.id}&name=${encodeURIComponent((business.name || '').replace(/\s+/g, '-'))}`}
                            className="inline-flex items-center gap-1 bg-teal-500 hover:bg-teal-400 text-white text-[9px] md:text-xs font-bold px-1.5 py-0.5 md:px-3 md:py-1.5 rounded-lg md:rounded-xl shadow"
                        >
                            צפייה בעסק <ArrowLeft className="w-3 h-3 md:w-3.5 md:h-3.5" />
                        </Link>
                    </motion.div>
                </motion.div>
            </div>
        </Link>
    );
}

// ─── Featured Banners Section (inline in Hero) ──────────────────────────────
function InlineFeaturedBanners() {
    const { data: settings = [] } = useQuery({
        queryKey: ['featuredBannersSettings'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'featured_banners' }),
        staleTime: 1000 * 60 * 5,
    });
    const { data: allBusinesses = [] } = useQuery({
        queryKey: ['activeBusinessesForBanners'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5,
    });

    if (!settings.length || !allBusinesses.length) return null;
    let bannerIds = [];
    try { bannerIds = JSON.parse(settings[0].value || '[]'); } catch { return null; }
    const businesses = bannerIds.map(id => allBusinesses.find(b => b.id === id)).filter(Boolean).slice(0, 2);
    if (!businesses.length) return null;

    return (
        <div className="px-4 md:px-24">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-16 mt-2 md:mt-6 mb-2 md:mb-0">
                {businesses.map(b => <FeaturedBannerCard key={b.id} business={b} />)}
            </div>
        </div>
    );
}

export default function HeroSection() {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [placeholder, setPlaceholder] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [loopNum, setLoopNum] = useState(0);
    const [typingSpeed, setTypingSpeed] = useState(150);
    const wrapperRef = useRef(null);

    const examples = ["אינסטלטור", "גרפיקאית", "יועץ משכנתאות", "מפתח אתרים", "קייטרינג", "צלם אירועים"];

    // Typing Effect
    useEffect(() => {
        const handleTyping = () => {
            const i = loopNum % examples.length;
            const fullText = "מה מחפשים? (לדוגמה: " + examples[i] + ")";
            
            setPlaceholder(isDeleting 
                ? fullText.substring(0, placeholder.length - 1) 
                : fullText.substring(0, placeholder.length + 1)
            );

            setTypingSpeed(isDeleting ? 30 : 100);

            if (!isDeleting && placeholder === fullText) {
                setTimeout(() => setIsDeleting(true), 2000);
            } else if (isDeleting && placeholder === "מה את/ה מחפש/ת? (לדוגמה: ") {
                setIsDeleting(false);
                setLoopNum(loopNum + 1);
            }
        };

        const timer = setTimeout(handleTyping, typingSpeed);
        return () => clearTimeout(timer);
    }, [placeholder, isDeleting, loopNum, typingSpeed]);

    // Close suggestions on click outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [wrapperRef]);

    // Live Search Logic
    useEffect(() => {
        let isActive = true;

        const fetchSuggestions = async () => {
            if (searchTerm.length < 2) {
                setSuggestions([]);
                return;
            }

            try {
                const results = await base44.entities.Business.filter({ is_active: true });
                if (!isActive) return;

                const term = searchTerm.toLowerCase();
                const matches = results.filter(b => 
                    b.name.toLowerCase().includes(term) || 
                    b.categories?.some(c => c.toLowerCase().includes(term))
                ).slice(0, 5);
                setSuggestions(matches);
                setShowSuggestions(true);
            } catch (error) {
                console.error(error);
            }
        };

        const timeoutId = setTimeout(fetchSuggestions, 300);
        return () => {
            clearTimeout(timeoutId);
            isActive = false;
        };
    }, [searchTerm]);

    const handleSearch = (e) => {
        e.preventDefault();
        setShowSuggestions(false);
        navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(searchTerm)}`);
    };

    return (
        <section className="relative bg-white pt-2 md:pt-4 pb-8 md:pb-10 px-0 text-center border-b border-slate-100 overflow-hidden">
            {/* Background Decoration */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] bg-teal-50/50 rounded-full blur-3xl opacity-60" />
                <div className="absolute top-[40%] -left-[10%] w-[40%] h-[40%] bg-slate-50 rounded-full blur-3xl opacity-80" />
            </div>

            <div className="w-full px-0 relative z-10 mb-2 md:mb-6">
                <InlineFeaturedBanners />
            </div>

            <div className="max-w-4xl mx-auto space-y-8 relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                >
                    <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-900 leading-[1.1] tracking-tight relative inline-block">
                        כל העסקים ובעלי המקצוע של הקהילה <br className="hidden md:block"/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-teal-500">
                            במקום אחד
                        </span>
                        <span className="text-teal-600 text-6xl md:text-7xl">.</span>
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ delay: 0.5, duration: 0.8 }}
                            className="absolute -bottom-4 right-0 h-2 bg-gradient-to-r from-teal-500 to-transparent rounded-full"
                        />
                    </h1>
                </motion.div>

                <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
                    className="text-xl text-slate-500 max-w-2xl mx-auto font-medium leading-relaxed"
                >
                    חיפוש מהיר, אמין ויעיל של עסקים ובעלי מקצוע איכותיים מהמגזר,
                    <br className="hidden sm:block" />
                    עם המלצות אמיתיות מהקהילה.
                </motion.p>

                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="max-w-2xl mx-auto mt-12 relative z-20"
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
                                if (searchTerm.length >= 2) setShowSuggestions(true);
                            }}
                            placeholder={placeholder}
                            className="w-full h-14 md:h-16 pl-20 md:pl-32 pr-10 md:pr-14 rounded-full border border-slate-200 bg-white/90 backdrop-blur-xl text-slate-900 text-base md:text-lg shadow-lg shadow-slate-200/50 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all duration-300 placeholder:text-slate-500 placeholder:opacity-100 appearance-none"
                        />
                        <button 
                            type="submit"
                            className="absolute left-1.5 top-1.5 bottom-1.5 bg-slate-900 hover:bg-teal-600 text-white px-5 md:px-8 rounded-full font-bold text-sm md:text-base transition-all duration-300 shadow-md hover:shadow-teal-500/25 hover:scale-[1.02] active:scale-[0.98]"
                        >
                            חפש
                        </button>
                    </form>

                    {/* Live Suggestions Dropdown */}
                    <AnimatePresence>
                        {showSuggestions && suggestions.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden text-right z-50"
                            >
                                <div className="p-2">
                                    <div className="text-xs font-bold text-slate-400 px-3 py-2">תוצאות מובילות</div>
                                    {suggestions.map((business) => (
                                        <Link 
                                            key={business.id}
                                            to={createPageUrl("Business") + `?id=${business.id}`}
                                            className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-lg group transition-colors"
                                            onClick={() => setShowSuggestions(false)}
                                        >
                                            <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                                                {business.image_urls?.[0] ? (
                                                    <img src={business.image_urls[0]} alt="" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                        <Building2 className="w-5 h-5" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-grow min-w-0">
                                                <div className="font-bold text-slate-900 group-hover:text-teal-600 truncate">{business.name}</div>
                                                <div className="text-xs text-slate-500 flex items-center gap-1">
                                                    <MapPin className="w-3 h-3" />
                                                    {business.locations?.[0] || 'כל הארץ'}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                    <div className="border-t border-slate-100 mt-2 pt-2">
                                        <button 
                                            onClick={handleSearch}
                                            className="w-full text-center py-2 text-sm text-teal-600 font-bold hover:bg-teal-50 rounded-lg transition-colors"
                                        >
                                            צפה בכל התוצאות עבור "{searchTerm}"
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Decorative shadow for the input */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-teal-500/20 to-slate-500/20 rounded-3xl blur-xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </motion.div>

                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="max-w-3xl mx-auto mt-10"
                >
                    <Link to={createPageUrl("Dashboard")} className="block group relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-[1px] shadow-2xl transition-transform hover:scale-[1.01]">
                        <div className="absolute inset-0 bg-gradient-to-r from-amber-200/20 via-teal-500/20 to-amber-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 animate-gradient-xy" />

                        <div className="relative flex flex-col sm:flex-row items-center gap-6 bg-slate-900/95 backdrop-blur-sm p-6 rounded-2xl h-full">
                            <div className="flex-shrink-0 relative">
                                <div className="absolute inset-0 bg-teal-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                                <div className="relative w-16 h-16 bg-gradient-to-br from-teal-500 to-teal-700 rounded-2xl flex items-center justify-center shadow-lg text-3xl group-hover:scale-110 transition-transform duration-300">
                                    🎁
                                </div>
                            </div>

                            <div className="text-center sm:text-right flex-grow space-y-2">
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                                    <h3 className="text-xl md:text-2xl font-bold text-white">
                                        בעל עסק? הצטרף אלינו!
                                    </h3>
                                    <span className="bg-amber-400 text-amber-950 text-xs font-black px-2 py-0.5 rounded shadow-sm animate-pulse">
                                        מבצע השקה
                                    </span>
                                </div>

                                <p className="text-slate-300">
                                    <span className="text-amber-300 font-bold text-lg">100 העסקים הראשונים - 3 חודשים חינם!</span>
                                    <br />
                                    <span className="opacity-90">ואח"כ רק ב-19 ₪ לחודש. </span>
                                    <span className="inline-flex items-center gap-1 text-teal-400 font-bold hover:text-teal-300 underline decoration-teal-400/30 underline-offset-4 transition-colors">
                                        איך זה עובד?
                                    </span>
                                </p>
                            </div>

                            <div className="hidden sm:flex items-center justify-center w-12 h-12 rounded-full border border-slate-700 group-hover:border-teal-500/50 group-hover:bg-teal-500/10 transition-all">
                                <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-teal-400 transition-colors" />
                            </div>
                        </div>
                    </Link>
                </motion.div>

            </div>
        </section>
    );
}