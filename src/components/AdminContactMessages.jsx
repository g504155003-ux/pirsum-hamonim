import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import BlockedSendersPanel from '@/components/admin/BlockedSendersPanel';
import { Ban, Loader2, Mail, Check, CheckCheck, X, Send, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import {
    countNeedsAttention, holdReasonLabel, isAwaitingApproval, isUndelivered, isUnseen,
} from '@/lib/contactOutcome';

const PAGE_SIZE = 20;

const TABS = [
    { id: 'new', label: 'חדשות', match: isUnseen, empty: 'אין הודעות חדשות' },
    { id: 'approval', label: 'ממתינות לאישור', match: isAwaitingApproval, empty: 'אין הודעות שממתינות לאישור' },
    { id: 'undelivered', label: 'לא נמסרו', match: isUndelivered, empty: 'כל ההודעות נמסרו' },
    { id: 'seen', label: 'נצפו', match: (m) => !isUnseen(m), empty: 'אין הודעות שנצפו' },
    { id: 'all', label: 'הכול', match: () => true, empty: 'אין הודעות' },
];

const formatDate = (value) => (value ? format(new Date(value), 'd בMMMM yyyy, HH:mm', { locale: he }) : '');

function DeliveryBadge({ message }) {
    if (isAwaitingApproval(message)) return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">ממתינה לאישור</Badge>;
    if (isUndelivered(message)) return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">לא נמסרה</Badge>;
    if (message.status === 'rejected') return <Badge className="bg-slate-200 text-slate-700 hover:bg-slate-200">נדחתה</Badge>;
    return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">נשלחה לבעל העסק</Badge>;
}

export default function AdminContactMessages({ onCountChange }) {
    const [messages, setMessages] = useState([]);
    const [blocked, setBlocked] = useState([]);
    const [admin, setAdmin] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [tab, setTab] = useState('new');
    const [visible, setVisible] = useState(PAGE_SIZE);
    const [busyId, setBusyId] = useState(null);

    const load = async () => {
        try {
            const list = await base44.entities.ContactMessage.list('-sent_date', 500);
            setMessages(Array.isArray(list) ? list : []);
            setLoadError(false);
        } catch (error) {
            console.error('Failed to load messages:', error);
            setLoadError(true);
        } finally {
            setIsLoading(false);
        }
    };

    const loadBlocked = async () => {
        const list = await base44.entities.BlockedContactSender.list('-created_date', 1000);
        setBlocked(Array.isArray(list) ? list : []);
    };

    useEffect(() => {
        load();
        loadBlocked().catch((error) => console.error('Failed to load blocked senders:', error));
        base44.auth.me().then(setAdmin).catch(() => {});
    }, []);

    useEffect(() => {
        if (!isLoading && !loadError) onCountChange?.(countNeedsAttention(messages));
    }, [messages, isLoading, loadError, onCountChange]);

    const counts = useMemo(
        () => Object.fromEntries(TABS.map((t) => [t.id, messages.filter(t.match).length])),
        [messages]
    );
    const activeTab = TABS.find((t) => t.id === tab);
    const filtered = messages.filter(activeTab.match);

    const seenFields = () => ({
        admin_seen_at: new Date().toISOString(),
        admin_seen_by: admin?.full_name || admin?.email || 'מנהל',
    });
    const patchLocal = (ids, patch) =>
        setMessages((prev) => prev.map((m) => (ids.includes(m.id) ? { ...m, ...patch } : m)));

    const run = async (id, action, errorText) => {
        setBusyId(id);
        try {
            await action();
            return true;
        } catch (error) {
            console.error(errorText, error);
            alert(errorText);
            return false;
        } finally {
            setBusyId(null);
        }
    };

    const setSeen = (message, seen) => run(message.id, async () => {
        const patch = seen ? seenFields() : { admin_seen_at: null, admin_seen_by: null };
        await base44.entities.ContactMessage.update(message.id, patch);
        patchLocal([message.id], patch);
    }, 'הסימון לא נשמר. נסו שוב.');

    const markAllSeen = () => run('all', async () => {
        const ids = messages.filter(isUnseen).map((m) => m.id);
        const patch = seenFields();
        await base44.entities.ContactMessage.bulkUpdate(ids.map((id) => ({ id, ...patch })));
        patchLocal(ids, patch);
    }, 'הסימון לא נשמר. נסו שוב.');

    const deliver = (message) => {
        if (!confirm(`לשלוח את ההודעה מ-${message.sender_name} לבעל העסק "${message.business_name}"?`)) return;
        run(message.id, async () => {
            const response = await base44.functions.invoke('deliverContactMessage', { id: message.id });
            await load();
            if (!response?.data?.success) alert(`ההודעה לא נמסרה: ${holdReasonLabel(response?.data?.hold_reason)}`);
        }, 'השליחה נכשלה. נסו שוב.');
    };

    const sameEmail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
    const isBlocked = (email) => blocked.some((b) => sameEmail(b.email, email));

    const block = async (rawEmail) => {
        const email = String(rawEmail || '').trim().toLowerCase();
        if (!email) return false;
        if (isBlocked(email)) {
            alert('הכתובת כבר חסומה.');
            return false;
        }
        if (!confirm(`לחסום את ${email}? לא יהיה אפשר לשלוח מהכתובת הזו הודעות לעסקים.`)) return false;
        return run('block', async () => {
            await base44.entities.BlockedContactSender.create({ email, blocked_by: admin?.full_name || admin?.email || null });
            await loadBlocked();
        }, 'החסימה לא נשמרה. נסו שוב.');
    };

    const unblock = (entry) => {
        if (!confirm(`לבטל את החסימה של ${entry.email}?`)) return;
        run('block', async () => {
            await base44.entities.BlockedContactSender.delete(entry.id);
            await loadBlocked();
        }, 'ביטול החסימה נכשל. נסו שוב.');
    };

    const reject = (message) => {
        if (!confirm('לדחות את ההודעה? היא לא תישלח לבעל העסק.')) return;
        run(message.id, async () => {
            const patch = { status: 'rejected', approved_date: new Date().toISOString(), ...(isUnseen(message) ? seenFields() : {}) };
            await base44.entities.ContactMessage.update(message.id, patch);
            patchLocal([message.id], patch);
        }, 'שגיאה בדחיית ההודעה.');
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-8 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-teal-600" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card dir="rtl">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle className="flex items-center gap-3 text-slate-900">
                        <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                            <Mail className="w-5 h-5 text-teal-600" />
                        </div>
                        הודעות לעסקים
                    </CardTitle>
                    <div className="flex gap-2">
                        {counts.new > 0 && (
                            <Button size="sm" variant="outline" onClick={markAllSeen} disabled={busyId !== null}>
                                {busyId === 'all' ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <CheckCheck className="w-4 h-4 ml-2" />}
                                סמן הכול כנצפה
                            </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={load} disabled={busyId !== null} aria-label="רענון">
                            <RefreshCw className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
                <p className="text-sm text-slate-600">
                    הודעות נשלחות לבעל העסק מיד. אחרי 10 הודעות ביום מאותו שולח, ההודעות הבאות ממתינות כאן לאישור.
                </p>
                <div className="flex flex-wrap gap-2">
                    {TABS.map((t) => {
                        const urgent = counts[t.id] > 0 && (t.id === 'approval' || t.id === 'undelivered');
                        return (
                            <button
                                key={t.id}
                                type="button"
                                aria-pressed={tab === t.id}
                                onClick={() => { setTab(t.id); setVisible(PAGE_SIZE); }}
                                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                                    tab === t.id
                                        ? 'bg-teal-700 text-white border-teal-700'
                                        : urgent
                                            ? 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                {t.label} ({counts[t.id]})
                            </button>
                        );
                    })}
                </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
                <BlockedSendersPanel blocked={blocked} onBlock={block} onUnblock={unblock} disabled={busyId !== null} />
                {loadError && <p className="text-red-700 text-center py-4">טעינת ההודעות נכשלה. לחצו על רענון.</p>}
                {!loadError && filtered.length === 0 && <p className="text-slate-500 text-center py-8">{activeTab.empty}</p>}
                <div className="space-y-4">
                    {filtered.slice(0, visible).map((message) => {
                        const busy = busyId === message.id;
                        const disabled = busyId !== null;
                        const pending = message.status === 'pending';
                        return (
                            <div
                                key={message.id}
                                className={`border rounded-lg p-4 ${isUnseen(message) ? 'bg-teal-50/40 border-teal-200' : 'bg-white border-slate-200'}`}
                            >
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <h3 className="font-bold text-lg text-slate-900">{message.business_name}</h3>
                                    <DeliveryBadge message={message} />
                                    {isUnseen(message) && <Badge className="bg-teal-700 text-white hover:bg-teal-700">חדשה</Badge>}
                                </div>
                                {pending && (
                                    <p className="text-sm font-medium text-red-800 mb-2">{holdReasonLabel(message.hold_reason)}</p>
                                )}
                                <div className="space-y-1 text-sm text-slate-600 break-words">
                                    <p><strong>מאת:</strong> {message.sender_name} (<a className="text-teal-700 hover:underline" href={`mailto:${message.sender_email}`}>{message.sender_email}</a>)</p>
                                    <p><strong>מייל בעל העסק:</strong> {message.business_owner_email || 'לא מוגדר'}</p>
                                    <p><strong>התקבלה:</strong> {formatDate(message.sent_date)}</p>
                                </div>
                                <div className="bg-white border border-slate-200 rounded-lg p-3 mt-3">
                                    <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">{message.message}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-3">
                                    {pending && (
                                        <>
                                            <Button size="sm" onClick={() => deliver(message)} disabled={disabled} className="bg-green-700 hover:bg-green-800 text-white">
                                                {busy ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : isAwaitingApproval(message) ? <Check className="w-4 h-4 ml-2" /> : <Send className="w-4 h-4 ml-2" />}
                                                {isAwaitingApproval(message) ? 'אשר ושלח' : 'שלח שוב'}
                                            </Button>
                                            <Button size="sm" variant="destructive" onClick={() => reject(message)} disabled={disabled}>
                                                <X className="w-4 h-4 ml-2" />
                                                דחה
                                            </Button>
                                        </>
                                    )}
                                    {isUnseen(message) ? (
                                        <Button size="sm" variant="outline" onClick={() => setSeen(message, true)} disabled={disabled}>
                                            <Eye className="w-4 h-4 ml-2" />
                                            ראיתי
                                        </Button>
                                    ) : (
                                        <>
                                            <span className="text-xs text-slate-500">
                                                נצפתה על ידי {message.admin_seen_by || 'מנהל'}, {formatDate(message.admin_seen_at)}
                                            </span>
                                            <Button size="sm" variant="ghost" onClick={() => setSeen(message, false)} disabled={disabled} className="text-slate-500">
                                                <EyeOff className="w-4 h-4 ml-2" />
                                                סמן כחדשה
                                            </Button>
                                        </>
                                    )}
                                    {isBlocked(message.sender_email) ? (
                                        <Badge className="mr-auto bg-red-100 text-red-800 hover:bg-red-100">השולח חסום</Badge>
                                    ) : (
                                        <Button size="sm" variant="ghost" onClick={() => block(message.sender_email)} disabled={disabled} className="mr-auto text-red-700 hover:text-red-800">
                                            <Ban className="w-4 h-4 ml-2" />
                                            חסום שולח
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                {filtered.length > visible && (
                    <div className="text-center mt-6">
                        <Button variant="outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                            הצג עוד ({filtered.length - visible})
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
