import React, { useState } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import BusinessCard from '@/components/agent/BusinessCard';
import useBusinessResults from '@/components/service-finder/useBusinessResults';

export default function BusinessResultsRow({ ids = [], offerEmail = false }) {
    const { data: businesses = [], isPending, isError, refetch } = useBusinessResults(ids);
    // idle | sending | sent | declined | login | error
    const [emailState, setEmailState] = useState('idle');
    const [sentTo, setSentTo] = useState('');
    const [emailError, setEmailError] = useState('');
    if (!ids.length) return null;
    if (isPending) return (
        <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> טוען את כרטיסיות העסקים...
        </div>
    );
    if (isError) return (
        <div role="alert" className="text-sm text-destructive">
            לא הצלחנו לטעון את כרטיסיות העסקים.
            <Button variant="link" size="sm" onClick={() => refetch()}>נסה שוב</Button>
        </div>
    );
    if (!businesses.length) return (
        <p className="text-sm text-muted-foreground">העסקים שנמצאו אינם זמינים כעת להצגה. אפשר לנסות חיפוש אחר.</p>
    );

    // הכותרת מציגה את המספר המדויק של הכרטיסיות שמוצגות בפועל,
    // כדי שהסיכום והכרטיסיות תמיד יהיו תואמים.
    const countLabel = businesses.length === 1
        ? 'מצאתי עסק אחד מתאים:'
        : `מצאתי ${businesses.length} עסקים מתאימים:`;

    const sendByEmail = async () => {
        if (emailState === 'sending') return;
        setEmailState('sending');
        setEmailError('');
        try {
            // השליחה מתבצעת רק לכתובת המייל של החשבון המחובר.
            const user = await base44.auth.me().catch(() => null);
            if (!user?.email) {
                setEmailState('login');
                return;
            }
            const res = await base44.functions.invoke('sendBusinessSearchResults', {
                business_ids: businesses.map((biz) => biz.id),
            });
            const data = res?.data ?? res;
            if (data?.success) {
                setSentTo(data.sent_to || user.email);
                setEmailState('sent');
            } else {
                setEmailError(data?.error || 'שליחת המייל נכשלה');
                setEmailState('error');
            }
        } catch {
            setEmailError('שליחת המייל נכשלה');
            setEmailState('error');
        }
    };

    return (
        <div className="w-full">
            <p className="text-xs font-bold text-slate-500 mb-1.5">{countLabel}</p>
            <div className="flex gap-3 overflow-x-auto pb-2 w-full">
                {businesses.map((biz) => <BusinessCard key={biz.id} biz={biz} />)}
            </div>

            {offerEmail && emailState === 'idle' && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <p className="text-sm text-foreground">האם לשלוח לך את פרטי העסקים למייל?</p>
                    <Button size="sm" onClick={sendByEmail} className="bg-teal-600 hover:bg-teal-700 text-white">
                        כן
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEmailState('declined')}>
                        לא
                    </Button>
                    <span className="text-xs text-muted-foreground">יישלח לחשבון המחובר שלך</span>
                </div>
            )}

            {emailState === 'sending' && (
                <div role="status" className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" /> שולח את פרטי העסקים למייל...
                </div>
            )}

            {emailState === 'sent' && (
                <div className="mt-2 space-y-1" dir="rtl">
                    <p className="text-sm text-teal-700 font-medium">
                        המייל נשלח לכתובת <span dir="ltr">{sentTo}</span>
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        לא רואה את המייל בתיבה? ייתכן שהוא נכנס לתיקיית הספאם. כדאי לבדוק שם, ולסמן אותו כ״לא ספאם״ כדי שהמיילים הבאים יגיעו ישירות לתיבה הראשית.
                    </p>
                </div>
            )}

            {emailState === 'declined' && (
                <p className="mt-2 text-sm text-muted-foreground">בסדר, לא נשלח מייל.</p>
            )}

            {emailState === 'login' && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <p className="text-sm text-muted-foreground">כדי לשלוח את המידע לחשבון המחובר יש להתחבר תחילה.</p>
                    <Button size="sm" onClick={() => base44.auth.redirectToLogin(window.location.href)} className="gap-1.5">
                        <LogIn className="w-3.5 h-3.5" />
                        התחברות
                    </Button>
                </div>
            )}

            {emailState === 'error' && (
                <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-sm text-red-600">
                    {emailError}
                    <Button variant="link" size="sm" onClick={sendByEmail}>נסה שוב</Button>
                </div>
            )}
        </div>
    );
}