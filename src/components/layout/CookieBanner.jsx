import React, { useState, useEffect } from 'react';
import { Cookie, X, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { recordPageView } from '@/lib/pageViewTracking';
import { motion, AnimatePresence } from 'framer-motion';

const COOKIE_KEY = 'pirsum_hamonim_cookie_consent';

export default function CookieBanner() {
    const [visible, setVisible] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    useEffect(() => {
        const consent = localStorage.getItem(COOKIE_KEY);
        if (!consent) {
            // הצג את הבאנר עם קצת עיכוב
            const t = setTimeout(() => setVisible(true), 800);
            return () => clearTimeout(t);
        }
    }, []);

    const accept = () => {
        localStorage.setItem(COOKIE_KEY, 'accepted');
        recordPageView(window.location.pathname);
        setVisible(false);
    };

    const decline = () => {
        localStorage.setItem(COOKIE_KEY, 'declined');
        setVisible(false);
    };

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-[200]"
                    dir="rtl"
                >
                    <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 overflow-hidden">
                        <div className="p-5">
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="bg-teal-500/20 p-2 rounded-lg">
                                        <Cookie className="w-5 h-5 text-teal-400" />
                                    </div>
                                    <h3 className="font-bold text-base">שימוש בעוגיות (Cookies)</h3>
                                </div>
                                <button onClick={decline} className="text-slate-400 hover:text-white transition-colors mt-0.5 flex-shrink-0">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <p className="text-slate-300 text-sm leading-relaxed mb-4">
                                אנו משתמשים בעוגיות כדי לשפר את חווית הגלישה שלך ולנתח את השימוש באתר (Google Analytics).
                                ניתן לאשר את כל העוגיות, או לאשר עוגיות הכרחיות בלבד.
                                {' '}<Link to={createPageUrl("PrivacyPolicy")} className="text-teal-400 underline underline-offset-2 hover:text-teal-300">קרא/י את מדיניות הפרטיות שלנו</Link>.
                            </p>

                            {showDetails && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    className="mb-4 space-y-2 text-xs text-slate-400 bg-slate-800 rounded-xl p-3"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0" />
                                        <span><strong className="text-slate-300">עוגיות הכרחיות:</strong> נדרשות לתפעול האתר – תמיד פעילות.</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0" />
                                        <span><strong className="text-slate-300">עוגיות אנליטיות (Google Analytics):</strong> עוזרות לנו להבין כיצד הגולשים משתמשים באתר.</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 bg-slate-400 rounded-full flex-shrink-0" />
                                        <span><strong className="text-slate-300">עוגיות פונקציונליות:</strong> שמירת העדפות המשתמש.</span>
                                    </div>
                                </motion.div>
                            )}

                            <div className="flex flex-col sm:flex-row gap-2">
                                <button
                                    onClick={accept}
                                    className="flex-1 bg-teal-500 hover:bg-teal-400 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-colors"
                                >
                                    אישור כל העוגיות
                                </button>
                                <button
                                    onClick={decline}
                                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium py-2.5 px-4 rounded-xl text-sm transition-colors"
                                >
                                    עוגיות הכרחיות בלבד
                                </button>
                            </div>

                            <button
                                onClick={() => setShowDetails(v => !v)}
                                className="mt-2 text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors mx-auto"
                            >
                                <Settings className="w-3 h-3" />
                                {showDetails ? 'הסתר פרטים' : 'פרטים נוספים'}
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}