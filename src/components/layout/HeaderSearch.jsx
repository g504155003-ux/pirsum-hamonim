import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Search, Loader2, Hash, MapPin, Tag, Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';

const typeIcon = { 'קטגוריה': Tag, 'עיר': MapPin, 'מילת מפתח': Hash, 'הצעה חכמה': Sparkles };

export default function HeaderSearch() {
    const [searchTerm, setSearchTerm] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [debounced, setDebounced] = useState('');
    const containerRef = useRef(null);
    const navigate = useNavigate();

    // debounce
    useEffect(() => {
        const t = setTimeout(() => setDebounced(searchTerm), 250);
        return () => clearTimeout(t);
    }, [searchTerm]);

    // סגירה בלחיצה חיצונית
    useEffect(() => {
        const handler = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) setIsOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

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
        setSearchTerm('');
        if (term.trim()) {
            base44.functions.invoke('updateUserPreferences', { search_term: term }).catch(console.error);
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(term)}`);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) goToSearch(searchTerm.trim());
    };

    const selectSuggestion = (label) => {
        setSearchTerm(label);
        goToSearch(label);
    };

    useEffect(() => {
        setIsOpen(searchTerm.trim().length >= 1);
    }, [searchTerm]);

    const renderItem = (item, key) => {
        const Icon = typeIcon[item.type] || Search;
        const isSmart = item.type === 'הצעה חכמה';
        return (
            <div
                key={key}
                onClick={() => selectSuggestion(item.label)}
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
        <motion.div
            ref={containerRef}
            animate={{ width: isFocused ? 560 : 130 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="relative hidden md:block max-w-full"
        >
            <form onSubmit={handleSearch} className="relative group">
                <input
                    type="text"
                    placeholder="חיפוש עסק, תחום או מילת מפתח..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => { setIsFocused(true); if (searchTerm.trim().length >= 1) setIsOpen(true); }}
                    onBlur={() => setIsFocused(false)}
                    className="w-full h-10 pr-10 pl-4 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-teal-500 transition-colors" />
            </form>

            <AnimatePresence>
                {isOpen && searchTerm.trim().length >= 1 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute top-full mt-2 w-full bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50"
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
                                <div className="flex border-t border-slate-100">
                                    <div
                                        onClick={handleSearch}
                                        className="flex-1 px-4 py-2.5 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors border-l border-slate-100 flex items-center justify-center gap-1.5"
                                    >
                                        <Search className="w-3.5 h-3.5" />
                                        חפש את &quot;{searchTerm.trim()}&quot;
                                    </div>
                                    <div
                                        onClick={() => {
                                            setIsOpen(false);
                                            navigate(`${createPageUrl("AgentSearch")}?q=${encodeURIComponent(searchTerm)}`);
                                        }}
                                        className="flex-1 px-4 py-2.5 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors flex items-center justify-center gap-1.5"
                                    >
                                        חיפוש חכם 🤖
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors" onClick={handleSearch}>
                                <div className="text-sm font-medium text-slate-700 mb-1">אין הצעות — חפש את &quot;{searchTerm.trim()}&quot;</div>
                                <div className="text-[10px] text-slate-400">Enter לחיפוש מלא</div>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}