import React, { useMemo, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format, addMonths, differenceInDays } from 'date-fns';
import { he } from 'date-fns/locale';
import { Mail, Eye } from 'lucide-react';

// סינון נמענים וירטואליים/אוטומטיים (כגון מסלול חינמי 3 חודשים) - הם מוצגים רק בלוח הניהול של המנהל
const isVirtualRecipient = (email) => {
    if (!email || typeof email !== 'string') return false;
    return email.includes('@system') || email.startsWith('free-virtual-');
};

export default function RecipientsHistory({ business }) {
    const recipientsHistory = (business?.recipients_history || []).filter(r => !isVirtualRecipient(r?.email));
    const pendingRecipients = (business?.pending_recipients_to_send || []).filter(email => !isVirtualRecipient(email));

    const [opensByRecipient, setOpensByRecipient] = useState({});
    const [totalOpens, setTotalOpens] = useState(0);

    useEffect(() => {
        let cancelled = false;
        if (!business?.id) return;
        (async () => {
            try {
                const opens = await base44.entities.EmailOpen.filter({ business_id: business.id });
                if (cancelled) return;
                const map = {};
                let total = 0;
                (opens || []).forEach((o) => {
                    const key = (o.recipient_email || '').toLowerCase();
                    if (!key) return;
                    total += o.open_count || 0;
                    map[key] = (map[key] || 0) + (o.open_count || 0);
                });
                setOpensByRecipient(map);
                setTotalOpens(total);
            } catch (e) {
                console.error('Failed to load opens for business:', e);
            }
        })();
        return () => { cancelled = true; };
    }, [business?.id]);

    const processedRecipients = useMemo(() => {
        const now = new Date();
        const threeMonthsAgo = addMonths(now, -3);

        return recipientsHistory.map(recipient => {
            const sentDate = new Date(recipient.sent_date);
            const expiryDate = addMonths(sentDate, 3);
            const daysUntilExpiry = differenceInDays(expiryDate, now);
            const isExpired = daysUntilExpiry <= 0;
            const isExpiringSoon = daysUntilExpiry > 0 && daysUntilExpiry <= 30;

            return {
                ...recipient,
                sentDate,
                expiryDate,
                daysUntilExpiry,
                isExpired,
                isExpiringSoon
            };
        }).sort((a, b) => b.sentDate - a.sentDate);
    }, [recipientsHistory]);

    const blockedRecipients = processedRecipients.filter(r => !r.isExpired);
    const availableRecipients = processedRecipients.filter(r => r.isExpired);

    const fmt = (d) => format(d, 'd.M.yyyy');

    // waiting for admin approval: the emails go out only after the business is approved
    if (recipientsHistory.length === 0 && pendingRecipients.length > 0) {
        return (
            <div className="rounded-[20px] bg-[var(--ds-surface-cream,#fdf8ec)] p-6 md:p-8">
                <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                    <span className="text-[40px] font-black leading-none text-[#11457a]">{pendingRecipients.length}</span>
                    <span className="pb-1 text-[16px] font-bold text-[#11457a]">מיילים ממתינים לשליחה</span>
                </div>
                <p className="mt-3 max-w-[560px] text-[14px] leading-relaxed text-[#5b7593]">
                    המיילים יישלחו אוטומטית אחרי שהמנהל יאשר את העסק. כשזה יקרה תקבלו עדכון במייל.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                    {pendingRecipients.map((email, i) => (
                        <span key={i} dir="ltr" className="inline-flex h-8 items-center rounded-full border border-[rgba(17,69,122,0.12)] bg-white px-3 text-[13px] text-[#11457a]">{email}</span>
                    ))}
                </div>
            </div>
        );
    }

    if (recipientsHistory.length === 0) {
        return (
            <div className="flex items-center gap-5 rounded-[20px] border border-dashed border-[rgba(17,69,122,0.2)] px-6 py-6 md:px-8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fef3cd] text-[#11457a]"><Mail className="h-5 w-5" /></span>
                <div>
                    <p className="text-[16px] font-bold text-[#11457a]">עדיין לא נשלחו מיילים פרסומיים</p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[#5b7593]">אחרי השליחה הראשונה יופיעו כאן הנמענים, מתי אפשר לשלוח לכל אחד שוב, וכמה פעמים המייל נפתח.</p>
                </div>
            </div>
        );
    }

    const stats = [
        { label: 'נמענים', value: processedRecipients.length },
        { label: 'אפשר לשלוח שוב', value: availableRecipients.length, note: 'עברו 3 חודשים מהשליחה' },
        { label: 'חסומים כרגע', value: blockedRecipients.length, note: 'נשלח אליהם בשלושת החודשים האחרונים' },
        ...(totalOpens > 0 ? [{ label: 'פתיחות', value: totalOpens }] : []),
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-[20px] bg-[var(--ds-surface-cream,#fdf8ec)] px-6 py-3 md:px-8 md:py-7">
                <div className={`grid grid-cols-2 gap-y-2 ${stats.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'} md:divide-x md:divide-x-reverse md:divide-[rgba(17,69,122,0.12)]`}>
                    {stats.map((st) => (
                        <div key={st.label} className="flex min-w-0 flex-col py-3 md:px-8 md:py-1 md:first:ps-0 md:last:pe-0">
                            <span className="text-[13px] font-bold text-[#5b7593]">{st.label}</span>
                            <span className={`mt-2 text-[34px] font-black leading-none tracking-tight ${st.value > 0 ? 'text-[#11457a]' : 'text-[#9fb2c8]'}`}>{st.value}</span>
                            {st.note && <span className="mt-2 hidden text-[12.5px] leading-snug text-[#5b7593] md:block">{st.note}</span>}
                        </div>
                    ))}
                </div>
            </div>

            <div className="overflow-hidden rounded-[20px] border border-[rgba(17,69,122,0.12)] bg-white">
                <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.8fr)] gap-4 border-b border-[rgba(17,69,122,0.12)] px-6 py-3 text-[12.5px] font-bold text-[#5b7593] md:grid">
                    <span>נמען</span><span>נשלח</span><span>מתי אפשר לשלוח שוב</span><span>פתיחות</span>
                </div>
                <ul className="max-h-[420px] divide-y divide-[rgba(17,69,122,0.08)] overflow-y-auto">
                    {processedRecipients.map((r, i) => {
                        const opens = opensByRecipient[(r.email || '').toLowerCase()] || 0;
                        const status = r.isExpired
                            ? { text: 'אפשר כבר עכשיו', cls: 'bg-[#e8f6e1] text-[#2f7d14]', dot: 'bg-[#4fbf26]' }
                            : r.isExpiringSoon
                                ? { text: `בעוד ${r.daysUntilExpiry} ימים`, cls: 'bg-[#fef3cd] text-[#8a6a00]', dot: 'bg-[#fbc403]' }
                                : { text: `מ-${fmt(r.expiryDate)}`, cls: 'bg-[#eef3f9] text-[#5b7593]', dot: 'bg-[#9fb2c8]' };
                        return (
                            <li key={i} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-6 py-3.5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.8fr)]">
                                <span dir="ltr" className="col-span-2 truncate text-start text-[14px] font-bold text-[#11457a] md:col-span-1 md:text-right">{r.email}</span>
                                <span className="text-[13.5px] text-[#5b7593]"><span className="md:hidden">נשלח </span>{fmt(r.sentDate)}</span>
                                <span><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${status.cls}`}><span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />{status.text}</span></span>
                                <span className={`inline-flex items-center gap-1.5 text-[13.5px] ${opens > 0 ? 'font-bold text-[#11457a]' : 'text-[#9fb2c8]'}`}><Eye className="h-4 w-4" />{opens > 0 ? opens : '—'}</span>
                            </li>
                        );
                    })}
                </ul>
            </div>

            <div className="ds-notice p-4 text-[13.5px] leading-relaxed">
                <p className="font-bold">איך זה עובד</p>
                <ul className="mt-1 list-disc space-y-0.5 ps-5">
                    <li>אי אפשר לשלוח לאותה כתובת פעמיים בתוך 3 חודשים. אחרי 3 חודשים הכתובת נפתחת שוב אוטומטית.</li>
                    <li>הנמענים משמשים לפרסום החודשי שנדרש כדי שהעסק יישאר באתר.</li>
                    <li>הפתיחות נספרות לפי טעינת תמונת מעקב, ולכן המספר האמיתי יכול להיות גבוה יותר (יש תוכנות מייל שחוסמות תמונות).</li>
                </ul>
            </div>
        </div>
    );
}
