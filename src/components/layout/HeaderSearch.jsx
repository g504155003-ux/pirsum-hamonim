import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, MapPin, X, Loader2, Building2 } from 'lucide-react';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { searchBusinesses } from '@/lib/searchUtils';

export default function HeaderSearch() {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [results, setResults] = useState([]);
    const containerRef = useRef(null);

    // Shared query with Home Page - fetches all active businesses once
    const { data: allBusinesses = [], isLoading: isDataLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5,
    });

    // המלצות לחיפוש בטקסט שלהן
    const { data: allRecs = [] } = useQuery({
        queryKey: ['approvedRecommendations'],
        queryFn: () => base44.entities.Recommendation.filter({ admin_approved: true, business_owner_approved: true }),
        staleTime: 1000 * 60 * 10,
        placeholderData: [],
    });

    // מפה של business_id → טקסטי המלצות
    const recsByBusinessId = React.useMemo(() => {
        const map = {};
        allRecs.forEach(r => {
            if (!map[r.business_id]) map[r.business_id] = [];
            if (r.comment) map[r.business_id].push(r.comment);
        });
        return map;
    }, [allRecs]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (query.length < 1) {
            setResults([]);
            setIsOpen(false);
            return;
        }

        const activeBusinesses = allBusinesses.filter(isBusinessSubscriptionActive);
        const searchResults = searchBusinesses(activeBusinesses, query, recsByBusinessId);
        const filtered = searchResults.slice(0, 8);

        setResults(filtered);
        if (filtered.length > 0 || query.length >= 3) {
            setIsOpen(true);
        } else {
            setIsOpen(false);
        }
    }, [query, allBusinesses, recsByBusinessId]);

    const isLoading = isDataLoading && query.length >= 1;

    const handleSearch = (e) => {
        e.preventDefault();
        if (query.trim()) {
            setIsOpen(false);
            // Track search
            base44.functions.invoke('updateUserPreferences', { search_term: query }).catch(console.error);
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(query)}`);
        }
    };

    return (
        <motion.div
            ref={containerRef}
            animate={{ width: isFocused ? 560 : 130 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="relative hidden md:block"
        >
            <form onSubmit={handleSearch} className="relative group">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => { setIsFocused(true); query.length >= 2 && setIsOpen(true); }}
                    onBlur={() => setIsFocused(false)}
                    placeholder="חיפוש עסק, תחום או שירות..."
                    className="w-full h-10 pr-10 pl-4 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-teal-500 transition-colors" />
            </form>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute top-full mt-2 w-full bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50"
                    >
                        {isLoading ? (
                            <div className="p-4 flex justify-center text-slate-400">
                                <Loader2 className="w-5 h-5 animate-spin" />
                            </div>
                        ) : (
                            <div className="py-2">
                                {results.length > 0 ? (
                                    <>
                                        {results.map(({ business, matchSource }) => (
                                            <div
                                                key={business.id}
                                                onClick={() => {
                                                    navigate(createBusinessUrl(business.id, business.name));
                                                    setIsOpen(false);
                                                    setQuery('');
                                                }}
                                                className="px-4 py-3 hover:bg-slate-50 cursor-pointer flex items-center gap-3 transition-colors border-b border-slate-50 last:border-0"
                                            >
                                                <div className="w-8 h-8 bg-teal-50 rounded-lg flex items-center justify-center flex-shrink-0 text-teal-600">
                                                    {business.image_urls?.[0] ? (
                                                        <img src={business.image_urls[0]} alt="" className="w-full h-full object-cover rounded-lg" />
                                                    ) : (
                                                        <Building2 className="w-4 h-4" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-slate-800 text-sm truncate">{business.name}</div>
                                                    <div className="text-xs text-slate-500 truncate flex items-center gap-1">
                                                        {business.categories?.[0]} • {business.locations?.[0] || 'כל הארץ'}
                                                    </div>
                                                </div>
                                                {matchSource && matchSource !== 'שם העסק' && (
                                                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                                                        {matchSource}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                        <div className="flex border-t border-slate-100">
                                            <div 
                                                onClick={handleSearch}
                                                className="flex-1 px-4 py-2 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors border-l border-slate-100"
                                            >
                                                צפה בכל התוצאות
                                            </div>
                                            <div 
                                                onClick={() => {
                                                    setIsOpen(false);
                                                    navigate(`${createPageUrl("AgentSearch")}?q=${encodeURIComponent(query)}`);
                                                }}
                                                className="flex-1 px-4 py-2 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors"
                                            >
                                                חיפוש חכם 🤖
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    query.length >= 2 && (
                                        <div 
                                            onClick={() => {
                                                setIsOpen(false);
                                                navigate(`${createPageUrl("AgentSearch")}?q=${encodeURIComponent(query)}`);
                                            }}
                                            className="p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="text-sm font-medium text-slate-700 mb-1">
                                                לא נמצאו תוצאות ישירות ל-"{query}"
                                            </div>
                                            <div className="flex items-center justify-center gap-2 text-teal-600 text-sm font-bold bg-teal-50 py-2 px-4 rounded-full mx-auto w-fit">
                                                <Search className="w-4 h-4" />
                                                לחץ לחיפוש חכם 🤖
                                            </div>
                                            <div className="text-[10px] text-slate-400 mt-2">
                                                נחפש גם בתיאורים, מסמכים ואתרי העסקים
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}