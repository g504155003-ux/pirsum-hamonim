import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Loader2, Building2 } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';

export default function HeaderSearch() {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [results, setResults] = useState([]);
    const containerRef = useRef(null);

    // Shared query with Home Page - fetches all active businesses once
    const { data: allBusinesses = [], isLoading: isDataLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5, // 5 minutes cache
    });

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

        // Helper to check if business is active based on subscription
        const isBusinessActiveSubscription = (business) => {
            if (!business.is_active) return false;
            if (!business.current_month_start_date) {
                 // Manual approval without start date
                return (business.total_recipients_sent || 0) > 0;
            }
            const monthStart = new Date(business.current_month_start_date);
            const savedRecipients = business.saved_recipients_for_next_month || 0;
            const extraDays = Math.floor(savedRecipients / 7) * 30;
            const monthEnd = addDays(monthStart, 30 + extraDays);
            return differenceInDays(monthEnd, new Date()) > 0;
        };

        // Client-side filtering
        const lowerQ = query.toLowerCase();
        const filtered = allBusinesses.filter(b => {
             // First check strict active criteria
             if (!isBusinessActiveSubscription(b)) return false;

             // Then match search query
             return (
                b.name?.toLowerCase().includes(lowerQ) || 
                b.description?.toLowerCase().includes(lowerQ) ||
                b.categories?.some(c => c?.toLowerCase().includes(lowerQ))
             );
        }).slice(0, 8);
        
        setResults(filtered);
        // Open if we have results OR if query is long enough for smart search
        if (filtered.length > 0 || query.length >= 3) {
            setIsOpen(true);
        } else {
            setIsOpen(false);
        }
    }, [query, allBusinesses]);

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
        <div ref={containerRef} className="relative w-full max-w-md mx-auto hidden md:block">
            <form onSubmit={handleSearch} className="relative group">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => query.length >= 2 && setIsOpen(true)}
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
                                        {results.map((business) => (
                                            <div
                                                key={business.id}
                                                onClick={() => {
                                                    const queryName = business.name ? `&name=${encodeURIComponent(business.name.replace(/\s+/g, '-'))}` : '';
                                                    navigate(`${createPageUrl("Business")}?id=${business.id}${queryName}`);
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
        </div>
    );
}