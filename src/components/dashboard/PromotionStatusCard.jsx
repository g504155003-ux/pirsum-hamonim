import React from 'react';
import { format } from 'date-fns';
import {
    getActivePromotionPointsCount,
    getNextPromotionPointExpiry,
    getPublishingEndDate,
    getPublishingDaysRemaining,
    isPublishingActive
} from '@/lib/promotionUtils';

// Publishing & promotion status (redesigned 24.11.2026): one cream panel, three typographic figures
// split by hairlines, instead of three tinted boxes with icon chips.
function Stat({ label, value, note, tone = 'ink', children }) {
    const valueCls = tone === 'muted' ? 'text-[#9fb2c8]' : 'text-[#11457a]';
    return (
        <div className="flex min-w-0 flex-col py-5 md:px-8 md:py-1 md:first:ps-0 md:last:pe-0">
            <span className="text-[13px] font-bold text-[#5b7593]">{label}</span>
            <span className={`mt-2 text-[34px] font-black leading-none tracking-tight ${valueCls}`}>{value}</span>
            {note && <span className="mt-2 text-[13px] leading-snug text-[#5b7593]">{note}</span>}
            {children}
        </div>
    );
}

export default function PromotionStatusCard({ business }) {
    if (!business) return null;

    const endDate = getPublishingEndDate(business);
    const daysRemaining = getPublishingDaysRemaining(business);
    const promoPoints = getActivePromotionPointsCount(business);
    const nextExpiry = getNextPromotionPointExpiry(business);
    const isActive = isPublishingActive(business);

    const isExpiringSoon = daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0;
    const isExpired = daysRemaining !== null && daysRemaining <= 0;
    const fmt = (d) => format(d, 'd.M.yyyy');

    const daysPill = endDate && (
        <span className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-bold ${
            isExpired ? 'bg-[#eef1f5] text-[#5b7593]' : isExpiringSoon ? 'bg-[#fdecec] text-[#c0392b]' : 'bg-[#e8f6e1] text-[#2f7d14]'
        }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isExpired ? 'bg-[#9fb2c8]' : isExpiringSoon ? 'bg-[#c0392b]' : 'bg-[#4fbf26]'}`} />
            {isExpired ? 'תקופת הפרסום הסתיימה' : `עוד ${daysRemaining} ימים`}
        </span>
    );

    return (
        <div className="mb-8">
            <h3 className="mb-4 text-[20px] font-black text-[#11457a]">סטטוס הפרסום</h3>
            <div className="rounded-[20px] bg-[var(--ds-surface-cream,#fdf8ec)] px-6 py-3 md:px-8 md:py-7">
                <div className="grid grid-cols-1 divide-y divide-[rgba(17,69,122,0.12)] md:grid-cols-3 md:divide-y-0 md:divide-x md:divide-x-reverse">
                    <Stat
                        label={isExpired ? 'הפרסום הסתיים ב-' : 'הפרסום פעיל עד'}
                        value={endDate ? fmt(endDate) : '—'}
                        tone={endDate && !isExpired ? 'ink' : 'muted'}
                        note={endDate ? null : 'תקופת הפרסום עוד לא הוגדרה'}
                    >
                        {daysPill}
                    </Stat>
                    <Stat
                        label="נקודות קידום"
                        value={promoPoints}
                        tone={promoPoints > 0 ? 'ink' : 'muted'}
                        note={isActive ? 'נצברו מפעילות ב-30 הימים האחרונים' : 'לא נספרות כשהפרסום אינו פעיל'}
                    />
                    <Stat
                        label="הנקודה הבאה פגה"
                        value={nextExpiry ? fmt(nextExpiry) : '—'}
                        tone={nextExpiry ? 'ink' : 'muted'}
                        note={nextExpiry ? 'נקודה שפגה כבר לא משפיעה על הדירוג' : 'אין כרגע נקודות פעילות'}
                    />
                </div>
            </div>

            {!isActive && endDate && (
                <div className="ds-notice mt-3 p-3 text-right text-sm">
                    תקופת הפרסום אינה פעילה, ולכן נקודות הקידום אינן משפיעות על הדירוג.
                </div>
            )}
        </div>
    );
}
