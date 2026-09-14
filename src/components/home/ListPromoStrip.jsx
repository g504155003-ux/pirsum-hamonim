import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Gift, ArrowLeft } from 'lucide-react';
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
                className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 shadow-xl shadow-teal-200/50 px-5 md:px-8 py-4 md:py-5 flex items-center justify-between gap-4 text-white transition-all hover:shadow-2xl hover:shadow-teal-300/60 group"
            >
                {/* עיטורי רקע */}
                <div className="absolute -top-8 -left-8 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
                <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-emerald-300/20 rounded-full blur-xl" />

                <div className="relative flex items-center gap-4 min-w-0">
                    <div className="relative flex-shrink-0 w-11 h-11 md:w-12 md:h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-inner">
                        <Gift className="w-6 h-6" />
                        <span className="absolute -top-1 -left-1 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-400"></span>
                        </span>
                    </div>
                    <div className="text-right min-w-0">
                        <h3 className="text-base md:text-xl font-black">הצטרפות לניוזלטר המבצעים</h3>
                        <p className="text-xs md:text-sm text-teal-50/90 hidden sm:block">קבלו את המבצעים וההטבות החמים ישר למייל</p>
                    </div>
                </div>
                <span className="relative flex items-center gap-2 bg-white text-teal-700 font-black text-xs md:text-sm px-4 md:px-5 py-2 md:py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 whitespace-nowrap shrink-0">
                    להצטרפות
                    <ArrowLeft className="w-4 h-4" />
                </span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={handleBusinessJoin}
            className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-l from-teal-600 to-teal-700 shadow-xl shadow-teal-200/50 px-5 md:px-8 py-4 md:py-5 flex items-center justify-between gap-4 text-white transition-all hover:shadow-2xl hover:shadow-teal-300/60 group"
        >
            <div className="relative flex items-center gap-4 min-w-0">
                <div className="flex-shrink-0 w-11 h-11 md:w-12 md:h-12 bg-white/15 rounded-2xl flex items-center justify-center shadow-inner">
                    <Store className="w-6 h-6" />
                </div>
                <div className="text-right min-w-0">
                    <h3 className="text-base md:text-xl font-black">בעל עסק? הצטרף אלינו!</h3>
                    <p className="text-xs md:text-sm text-teal-50/90 hidden sm:block">פרסמו את העסק שלכם בחינם והגיעו לקהל יעד איכותי</p>
                </div>
            </div>
            <span className="relative flex items-center gap-2 bg-white text-teal-700 font-black text-xs md:text-sm px-4 md:px-5 py-2 md:py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 whitespace-nowrap shrink-0">
                להצטרפות
                <ArrowLeft className="w-4 h-4" />
            </span>
        </button>
    );
}