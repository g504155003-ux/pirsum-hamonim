import React from 'react';
import { Calendar, TrendingUp, Clock, Flame } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import {
    getActivePromotionPointsCount,
    getNextPromotionPointExpiry,
    getPublishingEndDate,
    getPublishingDaysRemaining,
    isPublishingActive
} from '@/lib/promotionUtils';

export default function PromotionStatusCard({ business }) {
    if (!business) return null;

    const endDate = getPublishingEndDate(business);
    const daysRemaining = getPublishingDaysRemaining(business);
    const promoPoints = getActivePromotionPointsCount(business);
    const nextExpiry = getNextPromotionPointExpiry(business);
    const isActive = isPublishingActive(business);

    const isExpiringSoon = daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0;
    const isExpired = daysRemaining !== null && daysRemaining <= 0;

    return (
        <div className="bg-white border border-slate-100 rounded-xl p-6 mb-4">
            <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                סטטוס פרסום וקידום
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* תאריך סיום פרסום */}
                <div className={`p-4 rounded-xl border ${isExpiringSoon ? 'bg-red-50/50 border-red-100' : isExpired ? 'bg-gray-50 border-gray-200' : 'bg-slate-50/50 border-slate-100'}`}>
                    <div className="flex items-center gap-2 mb-2 justify-end">
                        <p className="text-sm font-bold text-slate-900">תוקף פרסום</p>
                        <div className={`${isExpiringSoon ? 'bg-red-100' : 'bg-slate-200'} p-1.5 rounded-lg`}>
                            <Calendar className={`w-4 h-4 ${isExpiringSoon ? 'text-red-600' : 'text-slate-600'}`} />
                        </div>
                    </div>
                    {endDate ? (
                        <>
                            <p className="text-lg font-black text-right text-slate-700">
                                {format(endDate, 'd/M/yyyy', { locale: he })}
                            </p>
                            <p className={`text-xs font-medium mt-1 text-right ${isExpiringSoon ? 'text-red-600' : isExpired ? 'text-gray-500' : 'text-slate-500'}`}>
                                {isExpired ? 'פג תוקפו' : `${daysRemaining} ימים נותרו`}
                            </p>
                        </>
                    ) : (
                        <p className="text-base font-bold text-slate-400 text-right mt-2">טרם הוגדר</p>
                    )}
                </div>

                {/* נקודות קידום פעילות */}
                <div className="p-4 rounded-xl border bg-teal-50/50 border-teal-100">
                    <div className="flex items-center gap-2 mb-2 justify-end">
                        <p className="text-sm font-bold text-teal-900">נקודות קידום</p>
                        <div className="bg-teal-100 p-1.5 rounded-lg">
                            <TrendingUp className="w-4 h-4 text-teal-600" />
                        </div>
                    </div>
                    <p className="text-3xl font-black text-teal-700 text-right">{promoPoints}</p>
                    <p className="text-xs font-medium text-teal-600 mt-1 text-right">
                        {isActive ? 'פעילות ב-30 ימים האחרונים' : 'לא זכאי (פרסום לא פעיל)'}
                    </p>
                </div>

                {/* תאריך פקיעת הקידום הקרוב */}
                <div className="p-4 rounded-xl border bg-orange-50/50 border-orange-100">
                    <div className="flex items-center gap-2 mb-2 justify-end">
                        <p className="text-sm font-bold text-orange-900">פקיעת קידום הבא</p>
                        <div className="bg-orange-100 p-1.5 rounded-lg">
                            <Clock className="w-4 h-4 text-orange-600" />
                        </div>
                    </div>
                    {nextExpiry ? (
                        <>
                            <p className="text-lg font-black text-right text-orange-700">
                                {format(nextExpiry, 'd/M/yyyy', { locale: he })}
                            </p>
                            <p className="text-xs font-medium text-orange-600 mt-1 text-right">
                                נקודה ראשונה תפוג
                            </p>
                        </>
                    ) : (
                        <p className="text-base font-bold text-orange-400 text-right mt-2">אין נקודות</p>
                    )}
                </div>
            </div>

            {!isActive && endDate && (
                <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-3 text-right">
                    <p className="text-sm text-gray-600 font-medium">
                        ⚠️ תקופת הפרסום אינה פעילה — נקודות הקידום אינן משפיעות על הדירוג.
                    </p>
                </div>
            )}
        </div>
    );
}