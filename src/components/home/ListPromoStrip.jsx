import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Gift, ArrowLeft } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

/**
 * פס פרסומי ברוחב מלא המשולב בין שורות רשימת העסקים — כל הריבוע לחיץ.
 * variant: 'business' (בעל עסק? הצטרף אלינו!) | 'newsletter' (הצטרפות לניוזלטר המבצעים)
 */
export default function ListPromoStrip({ variant, user, onNewsletterOpen }) {
    const navigate = useNavigate();

    const handleBusinessJoin = () => {
        if (user) {
            navigate(createPageUrl('Dashboard'));
        } else {
            base44.auth.redirectToLogin(createPageUrl('Dashboard'));
        }
    };

    if (variant === 'newsletter') {
        return (
            <button
                type="button"
                onClick={onNewsletterOpen}
                className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 shadow-xl shadow-teal-200/50 px-3 md:px-8 py-2.5 md:py-5 flex items-center justify-between gap-2 md:gap-4 text-white transition-all hover:scale-[1.01] hover:shadow-2xl hover:shadow-teal-300/60 group"
            >
                {/* עיטורי רקע */}
                <div className="absolute -top-8 -left-8 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-emerald-300/20 rounded-full blur-xl" />

                <div className="relative flex items-center gap-2 md:gap-4 min-w-0">
                    <div className="relative flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-inner">
                        <Gift className="w-4 h-4 md:w-6 md:h-6" />
                        <span className="absolute -top-1 -left-1 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-400"></span>
                        </span>
                    </div>
                    <div className="text-right min-w-0">
                        <h3 className="text-xs md:text-xl font-black whitespace-nowrap md:whitespace-normal">הצטרפות לניוזלטר המבצעים</h3>
                        <p className="text-xs md:text-sm text-teal-50/90 hidden sm:block">קבלו את המבצעים וההטבות החמים של העסקים ישר למייל</p>
                    </div>
                </div>
                <span className="relative flex items-center gap-1.5 md:gap-2 bg-white text-teal-700 font-black text-[11px] md:text-sm px-2.5 md:px-5 py-1.5 md:py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 whitespace-nowrap shrink-0">
                    להצטרפות
                    <ArrowLeft className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={handleBusinessJoin}
            className="w-full block group relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-[1px] shadow-xl transition-transform hover:scale-[1.01] text-right"
        >
            <div className="absolute inset-0 bg-gradient-to-r from-amber-200/20 via-teal-500/20 to-amber-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            <div className="relative flex flex-row items-center gap-4 bg-slate-900/95 backdrop-blur-sm px-5 md:px-8 py-2.5 md:py-5 rounded-2xl h-full">
                <div className="flex-shrink-0 relative">
                    <div className="absolute inset-0 bg-teal-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                    <div className="relative w-9 h-9 md:w-12 md:h-12 bg-gradient-to-br from-teal-500 to-teal-700 rounded-2xl flex items-center justify-center shadow-lg text-base md:text-2xl group-hover:scale-110 transition-transform duration-300">
                        🎁
                    </div>
                </div>
                <div className="text-right flex-grow min-w-0">
                    <div className="flex flex-wrap items-center justify-start gap-2">
                        <h3 className="text-base md:text-xl font-bold text-white">בעל עסק? הצטרף אלינו!</h3>
                        <span className="bg-amber-400 text-amber-950 text-[10px] md:text-xs font-black px-2 py-0.5 rounded shadow-sm animate-pulse">
                            מבצע השקה
                        </span>
                    </div>
                    <p className="text-xs md:text-sm text-slate-300 hidden sm:block">
                        <span className="text-amber-300 font-bold text-sm md:text-base">3 חודשים חינם!</span>
                        <span className="opacity-90 mr-1">ללא התחייבות!</span>
                    </p>
                </div>
                <div className="relative flex items-center justify-center w-8 h-8 md:w-11 md:h-11 rounded-full border-2 border-teal-500/60 bg-teal-500/15 group-hover:border-teal-400 group-hover:bg-teal-500/30 group-hover:scale-110 transition-all flex-shrink-0">
                    <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 text-teal-300 group-hover:text-teal-100 transition-colors" />
                </div>
            </div>
        </button>
    );
}