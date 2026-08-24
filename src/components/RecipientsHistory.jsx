import React, { useMemo, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, addMonths, differenceInDays } from 'date-fns';
import { he } from 'date-fns/locale';
import { Mail, Clock, CheckCircle, AlertCircle, MailOpen, Eye } from 'lucide-react';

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

    // אם אין היסטוריה אבל יש מיילים ממתינים לשליחה (עסק שממתין לאישור)
    if (recipientsHistory.length === 0 && pendingRecipients.length > 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-orange-600" />
                        מיילים ממתינים לשליחה
                    </CardTitle>
                    <CardDescription>
                        המיילים הבאים יישלחו אוטומטית לאחר אישור המנהל
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="w-5 h-5 text-orange-600" />
                            <span className="font-bold text-orange-900">ממתין לאישור מנהל</span>
                        </div>
                        <p className="text-sm text-orange-800">
                            המיילים יישלחו רק לאחר שהמנהל יאשר את העסק שלך. תקבל עדכון במייל כשהעסק יאושר והמיילים יישלחו.
                        </p>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="text-2xl font-bold text-blue-900 mb-1">{pendingRecipients.length}</div>
                        <div className="text-sm text-blue-700">מיילים ממתינים לשליחה</div>
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {pendingRecipients.map((email, index) => (
                            <div key={index} className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg">
                                <Mail className="w-4 h-4 text-gray-600" />
                                <span className="font-medium text-gray-900" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</span>
                                <Badge className="bg-orange-500 text-white mr-auto">
                                    <Clock className="w-3 h-3 ml-1" />
                                    ממתין
                                </Badge>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (recipientsHistory.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>היסטוריית נמענים</CardTitle>
                    <CardDescription>עדיין לא נשלחו מיילים פרסומיים</CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/30">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-3 text-xl font-black text-slate-900">
                            <div className="p-2 bg-slate-100 rounded-xl">
                                <Mail className="w-5 h-5 text-slate-700" />
                            </div>
                            היסטוריית נמענים
                        </CardTitle>
                        <CardDescription className="mt-1 text-slate-500 font-medium">
                            מעקב אחר נמענים, חסימה למניעת ספאם ופתיחות מיילים
                        </CardDescription>
                    </div>
                    {totalOpens > 0 && (
                        <div className="flex items-center gap-2 bg-teal-50 border border-teal-200 rounded-xl px-3 py-2">
                            <MailOpen className="w-5 h-5 text-teal-600" />
                            <div className="text-right">
                                <div className="text-[11px] text-teal-600 font-medium leading-none">סה"כ פתיחות</div>
                                <div className="text-base font-black text-teal-700 leading-tight">{totalOpens}</div>
                            </div>
                        </div>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
                {/* סטטיסטיקות */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                        <div className="text-3xl font-black text-slate-900">{processedRecipients.length}</div>
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-1">סה"כ נמענים</div>
                    </div>
                    <div className="bg-red-50 p-4 rounded-2xl border border-red-100 text-center">
                        <div className="text-3xl font-black text-red-600">{blockedRecipients.length}</div>
                        <div className="text-xs font-bold text-red-400 uppercase tracking-wide mt-1">חסומים לשימוש</div>
                    </div>
                    <div className="bg-teal-50 p-4 rounded-2xl border border-teal-100 text-center">
                        <div className="text-3xl font-black text-teal-600">{availableRecipients.length}</div>
                        <div className="text-xs font-bold text-teal-500 uppercase tracking-wide mt-1">זמינים לשימוש</div>
                    </div>
                </div>

                {/* רשימת נמענים */}
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {processedRecipients.map((recipient, index) => {
                        const openCount = opensByRecipient[(recipient.email || '').toLowerCase()] || 0;
                        return (
                            <div
                                key={index}
                                className={`p-4 rounded-2xl border transition-all duration-200 ${
                                    recipient.isExpired
                                        ? 'bg-teal-50/30 border-teal-100 hover:border-teal-200'
                                        : recipient.isExpiringSoon
                                            ? 'bg-yellow-50/30 border-yellow-100 hover:border-yellow-200'
                                            : 'bg-white border-slate-100 hover:border-slate-200'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                       <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
                                           <div className="flex items-center gap-2 min-w-0">
                                               <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                                                    <Mail className="w-4 h-4 text-slate-500" />
                                               </div>
                                               <span className="font-bold text-slate-900 text-sm md:text-base truncate">{recipient.email}</span>
                                           </div>
                                           <div className="flex items-center gap-2 flex-wrap">
                                               {recipient.isExpired ? (
                                                   <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-200 border-0 text-xs whitespace-nowrap px-2 py-1 rounded-lg">
                                                       <CheckCircle className="w-3 h-3 ml-1" />
                                                       זמין לשימוש
                                                   </Badge>
                                               ) : recipient.isExpiringSoon ? (
                                                   <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border-0 text-xs whitespace-nowrap px-2 py-1 rounded-lg">
                                                       <Clock className="w-3 h-3 ml-1" />
                                                       יפוג בקרוב
                                                   </Badge>
                                               ) : (
                                                   <Badge className="bg-red-100 text-red-700 hover:bg-red-200 border-0 text-xs whitespace-nowrap px-2 py-1 rounded-lg">
                                                       <AlertCircle className="w-3 h-3 ml-1" />
                                                       חסום כרגע
                                                   </Badge>
                                               )}
                                               {openCount > 0 && (
                                                   <Badge className="bg-teal-50 text-teal-700 border border-teal-200 text-xs whitespace-nowrap px-2 py-1 rounded-lg gap-1">
                                                       <Eye className="w-3 h-3" />
                                                       נפתח {openCount} פעמים
                                                   </Badge>
                                               )}
                                           </div>
                                       </div>
                                        <div className="text-xs md:text-sm space-y-1">
                                            <div className="text-gray-600 break-words">
                                                <span className="font-medium">תאריך שליחה:</span>{' '}
                                                {format(recipient.sentDate, 'd בMMMM yyyy', { locale: he })}
                                            </div>
                                            <div className="text-gray-600 break-words">
                                                <span className="font-medium">תאריך פקיעה (3 חודשים):</span>{' '}
                                                {format(recipient.expiryDate, 'd בMMMM yyyy', { locale: he })}
                                            </div>
                                            {!recipient.isExpired && (
                                                <div className={`font-semibold break-words ${
                                                    recipient.isExpiringSoon ? 'text-yellow-800' : 'text-red-800'
                                                }`}>
                                                    ⏳ נשארו {recipient.daysUntilExpiry} ימים עד שניתן יהיה לשלוח שוב
                                                </div>
                                            )}
                                            {recipient.isExpired && (
                                                <div className="font-semibold text-green-800 break-words">
                                                    ✅ ניתן לשלוח לכתובת זו שוב
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">💡 מידע חשוב</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                        <li>• לא ניתן לשלוח לאותה כתובת מייל פעמיים תוך 3 חודשים</li>
                        <li>• נמענים "חסומים" יהפכו ל"זמינים" אוטומטית לאחר 3 חודשים</li>
                        <li>• הנמענים משמשים לפרסום החודשי הנדרש להחזקת העסק באתר</li>
                        <li>• מספר הפתיחות מתבסס על טעינת תמונת מעקב — ייתכן שיהיה נמוך ממספר הפתיחות האמיתי עקב חסימת תמונות בחלק מלקוחות המייל</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}