import React from 'react';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { differenceInDays, addDays, format } from 'date-fns';
import { he } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export default function BusinessStatusBadge({ business, className }) {
    // 1. Business not active (pending approval or needs credits)
    if (!business.is_active) {
        const currentCredits = business.current_month_recipients_count || 0;
        
        // Waiting for admin approval
        if (currentCredits >= 7) {
            return (
                <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100", className)}>
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-bold">ממתין לאישור מנהל</span>
                </div>
            );
        }
        
        // Needs more credits
        const remaining = 7 - currentCredits;
        if (currentCredits > 0 || business.saved_recipients_for_next_month > 0) {
            return (
                <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 text-orange-700 border border-orange-100", className)}>
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm font-bold">עוד {remaining} נקודות לפרסום</span>
                </div>
            );
        }

        return (
            <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200", className)}>
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-bold">טיוטה - ממתין לפרסום</span>
            </div>
        );
    }

    // 2. Approved but hasn't started first month
    if (!business.current_month_start_date) {
        return (
            <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-yellow-50 text-yellow-700 border border-yellow-100", className)}>
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-bold">פרסום ראשוני</span>
            </div>
        );
    }

    // 3. Active - Calculate expiry
    const monthStart = new Date(business.current_month_start_date);
    const savedRecipients = business.saved_recipients_for_next_month || 0;
    const extraDays = Math.floor(savedRecipients / 7) * 30;
    const monthEnd = addDays(monthStart, 30 + extraDays);
    const daysRemaining = differenceInDays(monthEnd, new Date());

    if (daysRemaining <= 0) {
        return (
            <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 text-red-700 border border-red-100", className)}>
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-bold">לא פעיל (פג תוקף)</span>
            </div>
        );
    }

    if (daysRemaining <= 7) {
        return (
            <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 animate-pulse", className)}>
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-bold">מסתיים בעוד {daysRemaining} ימים</span>
            </div>
        );
    }

    return (
        <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-100", className)}>
            <CheckCircle className="w-4 h-4" />
            <div className="flex flex-col leading-none">
                <span className="text-sm font-bold">פעיל ({daysRemaining} ימים)</span>
                <span className="text-[10px] opacity-80 mt-0.5 hidden sm:inline-block">
                    עד {format(monthEnd, 'd MMM yyyy', { locale: he })}
                </span>
            </div>
        </div>
    );
}