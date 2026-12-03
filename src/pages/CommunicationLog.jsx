import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import {
    Mail, MessageSquare, Star, Send, CheckCircle, Clock, AlertTriangle,
    Eye, MousePointerClick, RefreshCw, ChevronDown, ChevronUp, Filter,
    Search, Loader2, Shield, Inbox, Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { buildSentEmailPreview } from '@/lib/sentEmailPreview';
import { buildContactMessageEmailHtml, buildContactOwnerEmail, resolveContactOwnerEmailContent } from '@/lib/contactMessageEmail';

const ADMIN_EMAIL_TYPES = {
    message: { label: 'הודעת מנהל', color: 'bg-slate-100 text-slate-700' },
    push: { label: 'מייל דחיפה', color: 'bg-yellow-100 text-yellow-700' },
    warning1: { label: 'התראה 1', color: 'bg-orange-100 text-orange-700' },
    warning2: { label: 'התראה 2', color: 'bg-red-100 text-red-700' },
    inquiry: { label: 'בירור', color: 'bg-purple-100 text-purple-700' },
    inquiry_renewal: { label: 'בירור חידוש', color: 'bg-amber-100 text-amber-700' },
    approval: { label: 'אישור עסק', color: 'bg-green-100 text-green-700' },
    monthly_summary: { label: 'סיכום חודשי', color: 'bg-indigo-100 text-indigo-700' },
    promotion: { label: 'מייל פרסומי', color: 'bg-teal-100 text-teal-700' },
    recommendation: { label: 'בקשת המלצה', color: 'bg-purple-100 text-purple-700' },
};

const CONTACT_STATUS = {
    pending: { label: 'ממתין לאישור', color: 'bg-yellow-100 text-yellow-700' },
    approved: { label: 'אושר', color: 'bg-green-100 text-green-700' },
    rejected: { label: 'נדחה', color: 'bg-red-100 text-red-700' },
};

function EmailStatusBadge({ email }) {
    if (email.bounced_at) return <Badge className="bg-red-100 text-red-700 gap-1"><AlertTriangle className="w-3 h-3" /> נכשל</Badge>;
    if (email.clicked_at) return <Badge className="bg-teal-100 text-teal-700 gap-1"><MousePointerClick className="w-3 h-3" /> נלחץ</Badge>;
    if (email.opened_at) return <Badge className="bg-green-100 text-green-700 gap-1"><Eye className="w-3 h-3" /> נפתח</Badge>;
    if (email.delivered_at) return <Badge className="bg-blue-100 text-blue-700 gap-1"><CheckCircle className="w-3 h-3" /> נמסר</Badge>;
    return <Badge className="bg-slate-100 text-slate-500 gap-1"><Clock className="w-3 h-3" /> נשלח</Badge>;
}

function RowIcon({ type }) {
    if (type === 'admin_email') return <div className="bg-teal-50 p-2 rounded-lg"><Mail className="w-4 h-4 text-teal-600" /></div>;
    if (type === 'contact_message') return <div className="bg-blue-50 p-2 rounded-lg"><MessageSquare className="w-4 h-4 text-blue-600" /></div>;
    if (type === 'recommendation') return <div className="bg-purple-50 p-2 rounded-lg"><Star className="w-4 h-4 text-purple-600" /></div>;
    if (type === 'sent_email') return <div className="bg-teal-50 p-2 rounded-lg"><Sparkles className="w-4 h-4 text-teal-600" /></div>;
    return <div className="bg-slate-50 p-2 rounded-lg"><Mail className="w-4 h-4 text-slate-400" /></div>;
}

export default function CommunicationLog() {
    const [isLoading, setIsLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminEmails, setAdminEmails] = useState([]);
    const [gmailAdminEmails, setGmailAdminEmails] = useState([]);
    const [contactMessages, setContactMessages] = useState([]);
    const [recommendationMessages, setRecommendationMessages] = useState([]);
    const [sentEmails, setSentEmails] = useState([]);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [gmailOnly, setGmailOnly] = useState(false);
    const [designerOnly, setDesignerOnly] = useState(false);
    const [expandedRow, setExpandedRow] = useState(null);
    const [detailItem, setDetailItem] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);
    const [opensMap, setOpensMap] = useState({});

    useEffect(() => {
        const init = async () => {
            try {
                const currentUser = await base44.auth.me();
                if (!currentUser || currentUser.role !== 'admin') {
                    setUser(currentUser || null);
                    setIsAdmin(false);
                    setIsLoading(false);
                    return;
                }
                setUser(currentUser);
                setIsAdmin(true);
                await loadAll();
            } catch (e) {
                console.error('Auth error:', e);
            } finally {
                setIsLoading(false);
            }
        };
        init();
    }, []);

    const loadAll = async () => {
        // שליחות ה-Gmail הפרטי נשלפות ישירות מהשרת — אחרת הן נדחקות מחוץ לחלון 500 הרשומות האחרונות
        const [emails, contacts, recs, sent, opens, gmailRes] = await Promise.all([
            base44.entities.AdminEmail.list('-sent_at', 500).catch(() => []),
            base44.entities.ContactMessage.list('-sent_date', 500).catch(() => []),
            base44.entities.RecommendationMessage.list('-sent_date', 500).catch(() => []),
            base44.entities.SentEmail.list('-sent_at', 500).catch(() => []),
            base44.entities.EmailOpen.list('-created_date', 1000).catch(() => []),
            base44.entities.AdminEmail.filter({ send_method: 'gmail' }, { sort: '-sent_at', limit: 500 }).catch(() => ({ items: [] })),
        ]);
        setAdminEmails(emails || []);
        setGmailAdminEmails(gmailRes?.items || []);
        setContactMessages(contacts || []);
        setRecommendationMessages(recs || []);
        setSentEmails(sent || []);
        const map = {};
        (opens || []).forEach((o) => {
            if (!o.source_id) return;
            const key = `${o.source_type}:${o.source_id}`;
            if (!map[key]) map[key] = { total: 0, openers: [], clicks: 0, clickers: [] };
            map[key].total += o.open_count || 0;
            if ((o.open_count || 0) > 0) map[key].openers.push({ email: o.recipient_email, count: o.open_count || 0 });
            map[key].clicks += o.click_count || 0;
            if ((o.click_count || 0) > 0) map[key].clickers.push({ email: o.recipient_email, count: o.click_count || 0 });
        });
        setOpensMap(map);
    };

    const unifiedList = useMemo(() => {
        const items = [];
        const seenAdminIds = new Set();

        // איחוד מיילי המנהל עם שליחות ה-Gmail הפרטי (ללא כפילויות)
        [...(adminEmails || []), ...(gmailAdminEmails || [])].forEach(e => {
            if (!e?.id || seenAdminIds.has(e.id)) return;
            seenAdminIds.add(e.id);
            items.push({
                id: e.id,
                type: 'admin_email',
                isGmail: e.send_method === 'gmail',
                // מיילי בקשת המלצה מחלון הפרסום (email_type='recommendation') מוצגים תחת לשונית "בקשות המלצה"
                filterType: e.email_type === 'recommendation' ? 'recommendation' : 'admin_email',
                source: 'מייל מנהל',
                sourceLabel: (ADMIN_EMAIL_TYPES[e.email_type]?.label) || e.email_type,
                sourceColor: (ADMIN_EMAIL_TYPES[e.email_type]?.color) || 'bg-slate-100 text-slate-700',
                recipient: e.to_email,
                subject: e.subject || '—',
                businessName: e.business_name,
                sentDate: e.sent_at,
                statusBadge: <EmailStatusBadge email={e} />,
                raw: e,
            });
        });

        (contactMessages || []).forEach(m => {
            items.push({
                id: m.id,
                type: 'contact_message',
                filterType: 'contact_message',
                source: 'הודעת לקוח',
                sourceLabel: (CONTACT_STATUS[m.status]?.label) || m.status,
                sourceColor: (CONTACT_STATUS[m.status]?.color) || 'bg-slate-100 text-slate-700',
                recipient: m.business_owner_email,
                subject: m.sender_name ? `מאת: ${m.sender_name}` : '—',
                businessName: m.business_name,
                sentDate: m.sent_date,
                statusBadge: <Badge className={(CONTACT_STATUS[m.status]?.color) || 'bg-slate-100 text-slate-700'} gap-1><MessageSquare className="w-3 h-3" /> {(CONTACT_STATUS[m.status]?.label) || m.status}</Badge>,
                raw: m,
            });
        });

        (recommendationMessages || []).forEach(r => {
            items.push({
                id: r.id,
                type: 'recommendation',
                filterType: 'recommendation',
                source: 'בקשת המלצה',
                sourceLabel: 'בקשת המלצה',
                sourceColor: 'bg-purple-100 text-purple-700',
                recipient: r.recipient_email,
                subject: r.sender_name ? `מאת: ${r.sender_name}` : '—',
                businessName: null,
                sentDate: r.sent_date,
                statusBadge: <Badge className="bg-purple-100 text-purple-700 gap-1"><Star className="w-3 h-3" /> נשלחה</Badge>,
                raw: r,
            });
        });

        (sentEmails || []).forEach(s => {
            const recips = Array.isArray(s.recipients) ? s.recipients : [];
            const recipientSummary = recips.length <= 1
                ? (recips[0] || '—')
                : `${recips.length} נמענים`;
            const statusMeta = s.status === 'error'
                ? { label: 'שגיאה', color: 'bg-red-100 text-red-700' }
                : s.status === 'test'
                ? { label: 'בדיקה', color: 'bg-amber-100 text-amber-700' }
                : { label: 'נשלח', color: 'bg-teal-100 text-teal-700' };
            const sentViaGmail = !!s.gmail_message_id;
            items.push({
                id: s.id,
                type: 'sent_email',
                isGmail: sentViaGmail,
                filterType: 'sent_email',
                source: sentViaGmail ? 'Gmail פרטי' : 'מעצב המיילים',
                sourceLabel: sentViaGmail ? 'Gmail פרטי' : 'מעצב המיילים',
                sourceColor: sentViaGmail ? 'bg-blue-100 text-blue-700' : 'bg-teal-100 text-teal-700',
                recipient: recipientSummary,
                subject: s.subject || '—',
                businessName: null,
                sentDate: s.sent_at,
                statusBadge: <Badge className={`${statusMeta.color} gap-1`}><Sparkles className="w-3 h-3" /> {statusMeta.label}</Badge>,
                raw: s,
            });
        });

        return items.sort((a, b) => new Date(b.sentDate) - new Date(a.sentDate));
    }, [adminEmails, gmailAdminEmails, contactMessages, recommendationMessages, sentEmails]);

    const filteredList = useMemo(() => {
        return unifiedList.filter(item => {
            if (filter !== 'all' && item.filterType !== filter) return false;
            if (gmailOnly && !item.isGmail) return false;
            if (designerOnly && item.type !== 'sent_email') return false;
            if (search) {
                const q = search.toLowerCase();
                const matches =
                    (item.recipient || '').toLowerCase().includes(q) ||
                    (item.subject || '').toLowerCase().includes(q) ||
                    (item.businessName || '').toLowerCase().includes(q) ||
                    (item.sourceLabel || '').toLowerCase().includes(q);
                if (!matches) return false;
            }
            return true;
        });
    }, [unifiedList, filter, search, gmailOnly, designerOnly]);

    const counts = useMemo(() => ({
        all: unifiedList.length,
        admin_email: unifiedList.filter(i => i.filterType === 'admin_email').length,
        contact_message: unifiedList.filter(i => i.filterType === 'contact_message').length,
        recommendation: unifiedList.filter(i => i.filterType === 'recommendation').length,
    }), [unifiedList]);

    const gmailCount = useMemo(
        () => unifiedList.filter(i => i.isGmail).length,
        [unifiedList]
    );

    const designerCount = useMemo(
        () => (sentEmails || []).length,
        [sentEmails]
    );

    const handleResendAdminEmail = async (item) => {
        if (!confirm(`לשלוח מחדש את המייל "${item.subject}" ל-${item.recipient}?`)) return;
        setActionLoading(item.id);
        try {
            const htmlBody = item.raw.html_body;
            if (!htmlBody) {
                alert('לא נשמר תוכן HTML מקורי עבור מייל זה. לא ניתן לשלוח מחדש.');
                return;
            }
            const result = await sendEmailViaResend({
                to: item.recipient,
                subject: item.subject,
                html: htmlBody,
                from_name: item.raw.from_name || 'מ׳חדש',
                ...(item.raw.reply_to ? { reply_to: item.raw.reply_to } : {}),
            });
            const res = result?.data || result;
            if (!res || res.success === false) {
                alert('שליחה חוזרת נכשלה: ' + (res?.error || 'שגיאה לא ידועה'));
                return;
            }
            await base44.entities.AdminEmail.create({
                business_id: item.raw.business_id,
                business_name: item.raw.business_name,
                to_email: item.recipient,
                subject: item.subject,
                email_type: item.raw.email_type,
                html_body: htmlBody,
                from_name: item.raw.from_name || null,
                reply_to: item.raw.reply_to || null,
                resend_email_id: res?.messageId || null,
                sent_at: new Date().toISOString(),
            });
            await loadAll();
            alert('✅ המייל נשלח מחדש בהצלחה!');
        } catch (e) {
            alert('שגיאה בשליחה חוזרת: ' + e.message);
        } finally {
            setActionLoading(null);
        }
    };

    // מאתרים את כתובת בעל העסק בזמן אמת מכרטיס העסק (ולא מהעותק שנשמר בעת שליחת ההודעה)
    const resolveContactOwnerEmail = async (item) => {
        const businessRecord = item.raw?.business_id
            ? await base44.entities.Business.get(item.raw.business_id).catch(() => null)
            : null;
        const ownerEmail = (businessRecord?.owner_email || '').trim();
        if (!ownerEmail) {
            alert('לא הוגדר מייל לבעל העסק בכרטיס העסק. עדכן את שדה "מייל בעל העסק" בעסק ונסה שוב.');
            return null;
        }
        if (ownerEmail !== item.raw.business_owner_email) {
            // מתקנים את הכתובת השמורה בהודעה כדי שהתצוגה והיסטוריית השליחה יהיו נכונות
            await base44.entities.ContactMessage.update(item.id, {
                business_owner_email: ownerEmail,
                business_name: businessRecord?.name || item.raw.business_name,
            });
        }
        return ownerEmail;
    };

    const handleResendContactMessage = async (item) => {
        setActionLoading(item.id);
        try {
            const ownerEmail = await resolveContactOwnerEmail(item);
            if (!ownerEmail) return;
            if (!confirm(`לשלוח מחדש את ההודעה מ-${item.raw.sender_name} ל-${ownerEmail}?`)) return;
            // משתמשים בדיוק בנושא ובגוף שנשלחו לבעל העסק במקור
            const original = resolveContactOwnerEmailContent(item.raw);
            const result = await sendEmailViaResend({
                to: ownerEmail,
                subject: original.subject,
                html: original.html,
                from_name: original.from_name,
                reply_to: original.reply_to,
            });
            const res = result?.data || result;
            if (!res || res.success === false) {
                alert('שליחה חוזרת נכשלה: ' + (res?.error || 'שגיאה לא ידועה'));
                return;
            }
            await loadAll();
            alert('✅ ההודעה נשלחה מחדש בהצלחה!');
        } catch (e) {
            alert('שגיאה בשליחה חוזרת: ' + e.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleResendRecommendation = async (item) => {
        if (!confirm(`לשלוח מחדש את ההודעה ל-${item.recipient}?`)) return;
        setActionLoading(item.id);
        try {
            const htmlBody = item.raw.sent_html;
            if (!htmlBody) {
                alert('לא נשמר תוכן HTML מקורי עבור הודעה זו. לא ניתן לשלוח מחדש.');
                return;
            }
            const result = await sendEmailViaResend({
                to: item.raw.recipient_email,
                subject: item.raw.sent_subject || `הודעה חדשה מ-${item.raw.sender_name}`,
                html: htmlBody,
                from_name: item.raw.sent_from_name || 'מ׳חדש',
                reply_to: item.raw.sent_reply_to || item.raw.sender_email,
            });
            const res = result?.data || result;
            if (!res || res.success === false) {
                alert('שליחה חוזרת נכשלה: ' + (res?.error || 'שגיאה לא ידועה'));
                return;
            }
            await loadAll();
            alert('✅ ההודעה נשלחה מחדש בהצלחה!');
        } catch (e) {
            alert('שגיאה בשליחה חוזרת: ' + e.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleApproveContactMessage = async (item) => {
        setActionLoading(item.id);
        try {
            const ownerEmail = await resolveContactOwnerEmail(item);
            if (!ownerEmail) return;
            if (!confirm(`לאשר את ההודעה מ-${item.raw.sender_name} ולשלוח ל-${ownerEmail}?`)) return;
            // אותה תבנית בדיוק כמו באישור המנהל — נשמרת לצורך שליחה חוזרת זהה
            const ownerEmailContent = buildContactOwnerEmail(item.raw);
            await base44.entities.ContactMessage.update(item.id, {
                status: 'approved',
                approved_date: new Date().toISOString(),
                business_owner_email: ownerEmail,
                sent_subject: ownerEmailContent.subject,
                sent_html: ownerEmailContent.html,
                sent_from_name: ownerEmailContent.from_name,
            });
            await sendEmailViaResend({
                to: ownerEmail,
                subject: ownerEmailContent.subject,
                html: ownerEmailContent.html,
                from_name: ownerEmailContent.from_name,
                reply_to: item.raw.sender_email,
            });
            await loadAll();
            alert('✅ ההודעה אושרה ונשלחה לבעל העסק!');
        } catch (e) {
            alert('שגיאה באישור: ' + e.message);
        } finally {
            setActionLoading(null);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-screen"><LoadingSpinner size="lg" /></div>;
    }

    if (!isAdmin) {
        return (
            <div className="container mx-auto py-20 text-center">
                <Shield className="h-12 w-12 mx-auto text-red-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">אין הרשאת גישה</p>
                <p className="mt-2 text-gray-500">דף זה מיועד למנהלי המערכת בלבד.</p>
            </div>
        );
    }

    const filterTabs = [
        { id: 'all', label: 'הכל', icon: Inbox },
        { id: 'admin_email', label: 'מיילי מנהל', icon: Mail },
        { id: 'contact_message', label: 'הודעות לקוח', icon: MessageSquare },
        { id: 'recommendation', label: 'בקשות המלצה', icon: Star },
    ];

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <div className="bg-white border-b border-slate-100 mb-8">
                <div className="container mx-auto px-4 py-10">
                    <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-2">
                        יומן תקשורת מלא
                        <span className="text-teal-600">.</span>
                    </h1>
                    <p className="text-slate-500 text-lg">כל המיילים וההודעות שנשלחו מהמערכת — במקום אחד.</p>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-20">
                <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                    <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                                <div className="bg-teal-50 p-2 rounded-lg"><Mail className="w-5 h-5 text-teal-600" /></div>
                                סה"כ שליחות: {unifiedList.length}
                            </CardTitle>
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative min-w-0 flex-1">
                                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                    <Input
                                        placeholder="חיפוש..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pr-9 w-full min-w-[180px] sm:w-56"
                                    />
                                </div>
                                <Button variant="outline" size="icon" onClick={loadAll} title="רענן">
                                    <RefreshCw className="w-4 h-4" />
                                </Button>
                                <Button
                                    variant={gmailOnly ? 'default' : 'outline'}
                                    onClick={() => setGmailOnly(v => !v)}
                                    className={`gap-2 ${gmailOnly ? 'bg-blue-600 text-white hover:bg-blue-700 border-blue-600' : 'border-blue-200 text-blue-700 hover:bg-blue-50'}`}
                                    title="הצג רק מיילים שנשלחו דרך ה-Gmail הפרטי של בעל העסק"
                                >
                                    <Mail className="w-4 h-4" />
                                    Gmail פרטי
                                    {gmailCount > 0 && (
                                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${gmailOnly ? 'bg-blue-500/30' : 'bg-blue-100'}`}>{gmailCount}</span>
                                    )}
                                </Button>
                                <Button
                                    variant={designerOnly ? 'default' : 'outline'}
                                    onClick={() => setDesignerOnly(v => !v)}
                                    className={`gap-2 ${designerOnly ? 'bg-teal-600 text-white hover:bg-teal-700 border-teal-600' : 'border-teal-200 text-teal-700 hover:bg-teal-50'}`}
                                    title="הצג רק מיילים שנשלחו דרך מעצב המיילים"
                                >
                                    <Sparkles className="w-4 h-4" />
                                    מעצב המיילים
                                    {designerCount > 0 && (
                                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${designerOnly ? 'bg-teal-500/30' : 'bg-teal-100'}`}>{designerCount}</span>
                                    )}
                                </Button>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2 mt-4">
                            {filterTabs.map(tab => {
                                const Icon = tab.icon;
                                const isActive = filter === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => setFilter(tab.id)}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                            isActive
                                                ? 'bg-teal-600 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        <Icon className="w-4 h-4" />
                                        {tab.label}
                                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                                            isActive ? 'bg-teal-500/30' : 'bg-white'
                                        }`}>{counts[tab.id]}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        {filteredList.length === 0 ? (
                            <div className="text-center py-16">
                                <Inbox className="w-12 h-12 mx-auto text-slate-300" />
                                <p className="mt-4 text-slate-400">אין שליחות להצגה</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {filteredList.map(item => {
                                    const isExpanded = expandedRow === item.id;
                                    return (
                                        <div key={`${item.type}-${item.id}`} className="hover:bg-slate-50/50 transition-colors">
                                            <div
                                                className="p-4 flex items-center gap-4 cursor-pointer"
                                                onClick={() => setExpandedRow(isExpanded ? null : item.id)}
                                            >
                                                <RowIcon type={item.type} />

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.sourceColor}`}>
                                                            {item.sourceLabel}
                                                        </span>
                                                        {item.businessName && (
                                                            <span className="text-xs text-slate-500 truncate">🏢 {item.businessName}</span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm font-medium text-slate-800 truncate">{item.subject}</p>
                                                    <p className="text-xs text-slate-400 truncate" dir="ltr" style={{ textAlign: 'right' }}>
                                                        {item.recipient || '—'}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-3 flex-shrink-0">
                                                    {(() => {
                                                        const op = opensMap[`${item.type}:${item.id}`];
                                                        if (op && op.clicks > 0) {
                                                            return (
                                                                <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200" title={`לחצו: ${op.clickers.map(c => `${c.email} (${c.count})`).join(', ')}`}>
                                                                    <MousePointerClick className="w-3 h-3" />
                                                                    {op.clicks} קליקים
                                                                </span>
                                                            );
                                                        }
                                                        return null;
                                                    })()}
                                                    {(() => {
                                                        const op = opensMap[`${item.type}:${item.id}`];
                                                        if (op && op.total > 0) {
                                                            return (
                                                                <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200" title={`פתחו: ${op.openers.map(o => `${o.email} (${o.count})`).join(', ')}`}>
                                                                    <Eye className="w-3 h-3" />
                                                                    {op.total} פתיחות
                                                                </span>
                                                            );
                                                        }
                                                        return null;
                                                    })()}
                                                    {item.statusBadge}
                                                    <span className="text-xs text-slate-400 whitespace-nowrap">
                                                        {item.sentDate ? format(new Date(item.sentDate), 'd/M/yy HH:mm', { locale: he }) : '—'}
                                                    </span>
                                                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                                                </div>
                                            </div>

                                            {isExpanded && (
                                                <div className="px-4 pb-4 pr-14 bg-slate-50/30">
                                                    <div className="bg-white border border-slate-100 rounded-xl p-4 space-y-3">
                                                        {item.type === 'admin_email' && (
                                                            <>
                                                                {item.raw.description && (
                                                                    <div>
                                                                        <p className="text-xs text-slate-400 mb-1">תיאור פנימי:</p>
                                                                        <p className="text-sm text-slate-600">{item.raw.description}</p>
                                                                    </div>
                                                                )}
                                                                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                                                                    {item.raw.opened_at && <span>👁️ נפתח: {format(new Date(item.raw.opened_at), 'd/M/yy HH:mm', { locale: he })}</span>}
                                                                    {item.raw.clicked_at && <span>🖱️ נלחץ: {format(new Date(item.raw.clicked_at), 'd/M/yy HH:mm', { locale: he })}</span>}
                                                                    {item.raw.delivered_at && <span>✅ נמסר: {format(new Date(item.raw.delivered_at), 'd/M/yy HH:mm', { locale: he })}</span>}
                                                                    {item.raw.bounced_at && <span>❌ נכשל: {format(new Date(item.raw.bounced_at), 'd/M/yy HH:mm', { locale: he })}</span>}
                                                                    {item.raw.resend_email_id && <span>🆔 Resend ID: {item.raw.resend_email_id}</span>}
                                                                </div>
                                                            </>
                                                        )}
                                                        {item.type === 'contact_message' && (
                                                            <>
                                                                <div>
                                                                    <p className="text-xs text-slate-400 mb-1">תוכן ההודעה:</p>
                                                                    <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">{item.raw.message}</p>
                                                                </div>
                                                                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                                                                    <span>📧 שולח: {item.raw.sender_email}</span>
                                                                    {item.raw.approved_date && <span>✅ אושר: {format(new Date(item.raw.approved_date), 'd/M/yy HH:mm', { locale: he })}</span>}
                                                                </div>
                                                            </>
                                                        )}
                                                        {item.type === 'recommendation' && (
                                                            <>
                                                                <div>
                                                                    <p className="text-xs text-slate-400 mb-1">תוכן הבקשה:</p>
                                                                    <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">{item.raw.message}</p>
                                                                </div>
                                                                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                                                                    <span>📧 שולח: {item.raw.sender_email}</span>
                                                                    <span>📌 מזהה המלצה: {item.raw.recommendation_id}</span>
                                                                </div>
                                                            </>
                                                        )}
                                                        {item.type === 'sent_email' && (
                                                            <>
                                                                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                                                                    <span>👥 נמענים: {Array.isArray(item.raw.recipients) ? item.raw.recipients.length : 0}</span>
                                                                    {item.raw.cc && item.raw.cc.length > 0 && <span>מאוסף (CC): {item.raw.cc.length}</span>}
                                                                    {item.raw.bcc && item.raw.bcc.length > 0 && <span>עותק מוסתר (BCC): {item.raw.bcc.length}</span>}
                                                                    {item.raw.gmail_message_id && <span>🆔 Gmail ID: {item.raw.gmail_message_id}</span>}
                                                                    {item.raw.status === 'error' && item.raw.error_message && <span className="text-red-600">❌ {item.raw.error_message}</span>}
                                                                </div>
                                                                {Array.isArray(item.raw.recipients) && item.raw.recipients.length > 0 && (
                                                                    <div>
                                                                        <p className="text-xs text-slate-400 mb-1">רשימת נמענים:</p>
                                                                        <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg" dir="ltr" style={{ textAlign: 'right' }}>{item.raw.recipients.join(', ')}</p>
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}

                                                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                                                            {item.type === 'admin_email' && item.raw.send_method !== 'gmail' && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={(e) => { e.stopPropagation(); handleResendAdminEmail(item); }}
                                                                    disabled={actionLoading === item.id}
                                                                    className="border-teal-200 text-teal-700 hover:bg-teal-50"
                                                                >
                                                                    {actionLoading === item.id ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Send className="w-4 h-4 ml-1" />}
                                                                    שלח מחדש
                                                                </Button>
                                                            )}
                                                            {item.type === 'admin_email' && item.raw.send_method === 'gmail' && (
                                                                <Badge className="bg-blue-50 text-blue-600 border border-blue-200 gap-1" title="מייל שנשלח דרך ה-Gmail הפרטי של בעל העסק — לא ניתן לשלוח מחדש מהמערכת">
                                                                    <Mail className="w-3 h-3" /> נשלח מ-Gmail פרטי
                                                                </Badge>
                                                            )}
                                                            {item.type === 'contact_message' && item.raw.status === 'pending' && (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={(e) => { e.stopPropagation(); handleApproveContactMessage(item); }}
                                                                    disabled={actionLoading === item.id}
                                                                    className="bg-green-600 hover:bg-green-700 text-white"
                                                                >
                                                                    {actionLoading === item.id ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <CheckCircle className="w-4 h-4 ml-1" />}
                                                                    אשר ושלח
                                                                </Button>
                                                            )}
                                                            {item.type === 'contact_message' && item.raw.status === 'approved' && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={(e) => { e.stopPropagation(); handleResendContactMessage(item); }}
                                                                    disabled={actionLoading === item.id}
                                                                    className="border-teal-200 text-teal-700 hover:bg-teal-50"
                                                                >
                                                                    {actionLoading === item.id ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Send className="w-4 h-4 ml-1" />}
                                                                    שלח מחדש
                                                                </Button>
                                                            )}
                                                            {item.type === 'recommendation' && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={(e) => { e.stopPropagation(); handleResendRecommendation(item); }}
                                                                    disabled={actionLoading === item.id}
                                                                    className="border-teal-200 text-teal-700 hover:bg-teal-50"
                                                                >
                                                                    {actionLoading === item.id ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Send className="w-4 h-4 ml-1" />}
                                                                    שלח מחדש
                                                                </Button>
                                                            )}
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={(e) => { e.stopPropagation(); setDetailItem(item); }}
                                                            >
                                                                פרטים מלאים
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Dialog open={!!detailItem} onOpenChange={(open) => !open && setDetailItem(null)}>
                <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>פרטי שליחה</DialogTitle>
                        <DialogDescription>{detailItem?.sourceLabel}</DialogDescription>
                    </DialogHeader>
                    {detailItem && (
                        <div className="space-y-4 mt-4">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div><span className="text-slate-400">סוג:</span> <span className="font-medium">{detailItem.sourceLabel}</span></div>
                                <div><span className="text-slate-400">נמען:</span> <span className="font-medium" dir="ltr">{detailItem.recipient}</span></div>
                                <div><span className="text-slate-400">נושא:</span> <span className="font-medium">{detailItem.subject}</span></div>
                                {detailItem.businessName && <div><span className="text-slate-400">עסק:</span> <span className="font-medium">{detailItem.businessName}</span></div>}
                                <div><span className="text-slate-400">תאריך:</span> <span className="font-medium">{detailItem.sentDate ? format(new Date(detailItem.sentDate), 'd בMMMM yyyy, HH:mm', { locale: he }) : '—'}</span></div>
                                {detailItem.type === 'admin_email' && detailItem.raw.send_method === 'gmail' && (
                                    <div><span className="text-slate-400">שליחה:</span> <span className="font-medium text-blue-600">Gmail פרטי</span></div>
                                )}
                            </div>
                            {(() => {
                                const htmlBody = detailItem.type === 'contact_message'
                                    ? buildContactMessageEmailHtml(detailItem.raw)
                                    : (detailItem.type === 'admin_email' ? detailItem.raw.html_body
                                    : (detailItem.type === 'sent_email' ? detailItem.raw.html_content
                                    : (detailItem.type === 'recommendation' ? detailItem.raw.sent_html : null)));
                                // שחזור המייל כפי שנשלח בפועל: תוכן פנימי נעטף בתבנית המערכת, מסמך שלם מוצג כמו שהוא
                                const previewHtml = buildSentEmailPreview(htmlBody, detailItem.recipient, detailItem.subject);
                                if (previewHtml) {
                                    return (
                                        <div className="space-y-2">
                                            <p className="text-xs text-slate-400">
                                                {detailItem.type === 'contact_message' && detailItem.raw.status === 'pending'
                                                    ? 'תצוגה מקדימה של המייל כפי שיישלח לאחר אישור:'
                                                    : 'תצוגת המייל כפי שנשלח:'}
                                            </p>
                                            <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                                                <iframe
                                                    title="תצוגת מייל"
                                                    srcDoc={previewHtml}
                                                    className="w-full"
                                                    style={{ minHeight: '420px', border: 0 }}
                                                    sandbox="allow-same-origin allow-popups"
                                                />
                                            </div>
                                        </div>
                                    );
                                }
                                return (
                                    <pre className="bg-slate-50 p-4 rounded-lg text-xs text-slate-600 overflow-x-auto whitespace-pre-wrap" dir="auto">
                                        {JSON.stringify(detailItem.raw, null, 2)}
                                    </pre>
                                );
                            })()}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}