import React from 'react';
import { Link } from 'react-router-dom';
import { Store, Mail, ArrowLeft } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';

/**
 * פס פרסומי ברוחב מלא המשולב בין שורות רשימת העסקים.
 * variant: 'business' (בעל עסק? הצטרף אלינו!) | 'newsletter' (הצטרפות לניוזלטר המבצעים)
 */
export default function ListPromoStrip({ variant, user, onNewsletterOpen }) {
    if (variant === 'newsletter') {
        return (
            <button
                type="button"
                onClick={onNewsletterOpen}
                className="w-full flex items-center justify-between gap-4 bg-white border-2 border-teal-200 hover:border-teal-400 rounded-2xl px-5 md:px-8 py-4 md:py-5 shadow-sm hover:shadow-md transition-all group"
            >
                <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                        <Mail className="w-6 h-6 text-teal-600" />
                    </div>
                    <div className="text-right min-w-0">
                        <h3 className="text-base md:text-xl font-black text-slate-900">הצטרפות לניוזלטר המבצעים</h3>
                        <p className="text-xs md:text-sm text-slate-500 hidden sm:block">קבלו את המבצעים וההטבות החמים ישר למייל</p>
                    </div>
                </div>
                <span className="flex items-center gap-2 text-teal-600 font-bold shrink-0 transition-all group-hover:gap-3">
                    להצטרפות
                    <ArrowLeft className="w-5 h-5" />
                </span>
            </button>
        );
    }

    const cta = user ? (
        <Button asChild className="bg-white text-teal-700 hover:bg-teal-50 font-bold rounded-lg px-5 md:px-6 shrink-0">
            <Link to={createPageUrl('Dashboard')}>להצטרפות</Link>
        </Button>
    ) : (
        <Button
            onClick={() => base44.auth.redirectToLogin(createPageUrl('Dashboard'))}
            className="bg-white text-teal-700 hover:bg-teal-50 font-bold rounded-lg px-5 md:px-6 shrink-0"
        >
            להצטרפות
        </Button>
    );

    return (
        <div className="w-full flex items-center justify-between gap-4 rounded-2xl px-5 md:px-8 py-4 md:py-5 bg-gradient-to-l from-teal-600 to-teal-700 text-white shadow-md">
            <div className="flex items-center gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6" />
                </div>
                <div className="text-right min-w-0">
                    <h3 className="text-base md:text-xl font-black">בעל עסק? הצטרף אלינו!</h3>
                    <p className="text-xs md:text-sm text-teal-50/90 hidden sm:block">פרסמו את העסק שלכם בחינם והגיעו לקהל יעד איכותי</p>
                </div>
            </div>
            {cta}
        </div>
    );
}