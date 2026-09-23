import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { sendWeeklyNewsletter } from '@/functions/sendWeeklyNewsletter';
import NewsletterCoverDesigner from '@/components/newsletter/NewsletterCoverDesigner';
import WhatsAppSendDialog from '@/components/newsletter/WhatsAppSendDialog';
import { buildNewsletterPdf } from '@/lib/newsletterPdf';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format, subDays } from 'date-fns';
import { he } from 'date-fns/locale';
import {
    FileDown, Send, MessageCircle, ExternalLink, Loader2, Newspaper,
    Eye, MousePointerClick, BarChart3, History, ArrowRight, ShieldAlert
} from 'lucide-react';

export default function AdminWeeklyNewsletter() {
    const [user, setUser] = useState(null);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [issues, setIssues] = useState([]);
    const [draft, setDraft] = useState({
        issue_number: 1,
        date_text: '',
        title: 'ניוזלטר המבצעים',
        subtitle: 'כל המבצעים והעסקים החדשים של השבוע — במקום אחד',
    });
    const [generating, setGenerating] = useState(false);
    const [generateError, setGenerateError] = useState('');
    const [currentIssue, setCurrentIssue] = useState(null);
    const [sending, setSending] = useState(false);
    const [sendResult, setSendResult] = useState(null);
    const [whatsappOpen, setWhatsappOpen] = useState(false);
    const [whatsappNumbers, setWhatsappNumbers] = useState([]);
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(false);

    useEffect(() => {
        base44.auth.me()
            .then((u) => setUser(u))
            .catch(() => setUser(null))
            .finally(() => setIsCheckingAuth(false));
    }, []);

    const loadIssues = async () => {
        const list = await base44.entities.NewsletterIssue.list('-issue_number', 50).catch(() => []);
        setIssues(list || []);
        if (list && list.length > 0) {
            setDraft((prev) => ({ ...prev, issue_number: (list[0].issue_number || 0) + 1 }));
        }
    };

    useEffect(() => {
        const now = new Date();
        const weekAgo = subDays(now, 7);
        setDraft((prev) => ({
            ...prev,
            date_text: `מבצעי ${format(weekAgo, 'd.MM', { locale: he })} – ${format(now, 'd.MM.yyyy', { locale: he })}`,
        }));
        loadIssues();
    }, []);

    const loadStats = async (issueId) => {
        if (!issueId) return;
        setStatsLoading(true);
        const records = await base44.entities.EmailOpen.filter({ business_id: issueId }).catch(() => []);
        const list = records || [];
        setStats({
            recipients: list.length,
            opened: list.filter((r) => (r.open_count || 0) > 0).length,
            totalOpens: list.reduce((sum, r) => sum + (r.open_count || 0), 0),
            clicked: list.filter((r) => (r.click_count || 0) > 0).length,
            totalClicks: list.reduce((sum, r) => sum + (r.click_count || 0), 0),
        });
        setStatsLoading(false);
    };

    const handleGenerate = async () => {
        setGenerating(true);
        setGenerateError('');
        try {
            const businesses = await base44.entities.Business.filter({ is_active: true }, '-updated_date', 500);
            const now = new Date();
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

            // מבצעים: תמונה זמנית פעילה שהועלתה בשבוע האחרון
            const promos = (businesses || []).filter(
                (b) => b.temporary_image_url &&
                    b.temporary_image_expiry_date &&
                    new Date(b.temporary_image_expiry_date) > now &&
                    new Date(b.updated_date) >= weekAgo
            );
            // עסקים חדשים שאושרו בשבוע האחרון (שאינם כבר ברשימת המבצעים)
            const promoIds = new Set(promos.map((b) => b.id));
            const newBusinesses = (businesses || []).filter(
                (b) => !promoIds.has(b.id) &&
                    b.created_date &&
                    new Date(b.created_date) >= weekAgo
            );

            const { doc, contentList } = await buildNewsletterPdf({ config: draft, promos, newBusinesses });
            const blob = doc.output('blob');
            const file = new File([blob], `newsletter-${draft.issue_number}.pdf`, { type: 'application/pdf' });
            const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });

            const issue = await base44.entities.NewsletterIssue.create({
                issue_number: draft.issue_number,
                date_text: draft.date_text,
                title: draft.title,
                subtitle: draft.subtitle,
                pdf_url: file_url,
                content_json: JSON.stringify(contentList),
                status: 'draft',
                promo_count: promos.length,
                new_business_count: newBusinesses.length,
                generated_at: new Date().toISOString(),
            });

            setCurrentIssue(issue);
            setSendResult(null);
            setStats(null);
            await loadIssues();
        } catch (e) {
            console.error(e);
            setGenerateError(e?.message || 'אירעה שגיאה בהפקת הגיליון');
        } finally {
            setGenerating(false);
        }
    };

    const handleSendEmail = async () => {
        if (!currentIssue) return;
        setSending(true);
        setSendResult(null);
        try {
            const res = await sendWeeklyNewsletter({ issue_id: currentIssue.id });
            const data = res.data || {};
            setSendResult(data);
            if (data.success) {
                setCurrentIssue((prev) => prev ? {
                    ...prev,
                    status: 'sent',
                    email_sent_at: new Date().toISOString(),
                    email_recipients_count: data.sent || prev.email_recipients_count,
                } : prev);
                await loadIssues();
            }
        } catch (e) {
            const message = e?.response?.data?.message || e?.response?.data?.error || e?.message || 'השליחה נכשלה';
            setSendResult({ success: false, message });
        } finally {
            setSending(false);
        }
    };

    const handleOpenWhatsapp = async () => {
        const subs = await base44.entities.NewsletterSubscriber.filter(
            { subscription_type: 'whatsapp', is_active: true },
            '-created_date',
            1000,
        ).catch(() => []);
        setWhatsappNumbers((subs || []).map((s) => s.whatsapp).filter(Boolean));
        setWhatsappOpen(true);
    };

    if (isCheckingAuth) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
            </div>
        );
    }

    if (!user || user.role !== 'admin') {
        return (
            <div className="max-w-md mx-auto mt-20 text-center">
                <ShieldAlert className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h1 className="text-xl font-bold text-slate-900">אין הרשאה לצפות בעמוד זה</h1>
                <p className="text-slate-500 mt-2 text-sm">עמוד זה מיועד למנהלי המערכת בלבד.</p>
            </div>
        );
    }

    const viewerUrl = currentIssue ? `${window.location.origin}/newsletter/${currentIssue.id}` : '';

    return (
        <div className="container mx-auto px-4 py-8 max-w-5xl space-y-6">

            {/* כותרת */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-3">
                        <div className="bg-teal-50 p-2.5 rounded-xl"><Newspaper className="w-7 h-7 text-teal-600" /></div>
                        ניהול הניוזלטר השבועי
                    </h1>
                    <p className="text-slate-500 mt-1.5">הפקת גיליון PDF שבועי של המבצעים, ושליחתו למנויים במייל ובוואטסאפ</p>
                </div>
                <Link to={window.location.pathname.startsWith('/Admin') ? '/Admin' : '/Dashboard'}>
                    <Button variant="outline" className="font-bold">
                        <ArrowRight className="w-4 h-4 ml-1" /> חזרה לניהול
                    </Button>
                </Link>
            </div>

            {/* עיצוב עמוד השער */}
            <NewsletterCoverDesigner value={draft} onChange={setDraft} disabled={generating} />

            {/* הפקת הגיליון */}
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><FileDown className="w-5 h-5 text-teal-600" /></div>
                        הפקת הגיליון השבועי
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                    <p className="text-sm text-slate-500 leading-relaxed">
                        הגיליון יכלול את כל המבצעים שהועלו ב-7 הימים האחרונים (עמוד לכל מבצע), את העסקים החדשים שאושרו בשבוע האחרון,
                        ובסוף הקובץ יתווסף אוטומטית עמוד שיווקי לעסקים ולצרכנים. בכל עמוד יופיע הלוגו של פרסום המונים וקישור לאתר.
                    </p>
                    <Button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-base py-3 px-8"
                    >
                        {generating ? <Loader2 className="w-5 h-5 animate-spin ml-2" /> : <FileDown className="w-5 h-5 ml-2" />}
                        {generating ? 'מפיק את הגיליון...' : 'הפק PDF ושמור גיליון'}
                    </Button>
                    {generateError && (
                        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">{generateError}</p>
                    )}
                </CardContent>
            </Card>

            {/* הגיליון שהופק — תצוגה מקדימה ושליחה */}
            {currentIssue && (
                <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                    <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                        <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold flex-wrap">
                            גיליון מספר {currentIssue.issue_number}
                            <Badge className={currentIssue.status === 'sent' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'}>
                                {currentIssue.status === 'sent' ? 'נשלח במייל' : 'ממתין לשליחה'}
                            </Badge>
                            <span className="text-sm font-normal text-slate-400">
                                {currentIssue.promo_count || 0} מבצעים · {currentIssue.new_business_count || 0} עסקים חדשים
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-5">
                        <div className="rounded-2xl overflow-hidden border-2 border-slate-200 bg-slate-100" style={{ height: 560 }}>
                            <iframe src={currentIssue.pdf_url} title={`גיליון ${currentIssue.issue_number}`} className="w-full h-full" />
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <Button
                                onClick={handleSendEmail}
                                disabled={sending}
                                className="bg-slate-900 hover:bg-slate-800 text-white font-bold"
                            >
                                {sending ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Send className="w-4 h-4 ml-2" />}
                                שליחה במייל לכל מנויי הניוזלטר
                            </Button>
                            <Button
                                onClick={handleOpenWhatsapp}
                                className="bg-green-600 hover:bg-green-700 text-white font-bold"
                            >
                                <MessageCircle className="w-4 h-4 ml-2" />
                                שליחה דרך הוואטסאפ
                            </Button>
                            <a href={viewerUrl} target="_blank" rel="noopener noreferrer">
                                <Button variant="outline" className="font-bold">
                                    <ExternalLink className="w-4 h-4 ml-2" />
                                    עמוד הצפייה לנמענים
                                </Button>
                            </a>
                            <Button variant="outline" onClick={() => loadStats(currentIssue.id)} className="font-bold">
                                <BarChart3 className="w-4 h-4 ml-2" />
                                רענן מדידות
                            </Button>
                        </div>

                        {sendResult && (
                            <div className={`text-sm rounded-xl p-4 border ${sendResult.success ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                                {sendResult.message ? sendResult.message :
                                    sendResult.restricted ? sendResult.message :
                                    `נשלח בהצלחה ל-${sendResult.sent || 0} נמענים${sendResult.failed ? ` · ${sendResult.failed} נכשלו` : ''}`}
                            </div>
                        )}

                        {/* מדידת פתיחות וקליקים */}
                        {stats && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div className="bg-teal-50 rounded-xl p-4 text-center border border-teal-100">
                                    <Eye className="w-4 h-4 text-teal-500 mx-auto mb-1" />
                                    <div className="text-xl font-black text-teal-700">{stats.opened}</div>
                                    <div className="text-xs text-teal-600 font-medium">פתיחות ייחודיות</div>
                                </div>
                                <div className="bg-teal-50 rounded-xl p-4 text-center border border-teal-100">
                                    <Eye className="w-4 h-4 text-teal-400 mx-auto mb-1" />
                                    <div className="text-xl font-black text-teal-700">{stats.totalOpens}</div>
                                    <div className="text-xs text-teal-600 font-medium">סך פתיחות</div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-200">
                                    <MousePointerClick className="w-4 h-4 text-slate-500 mx-auto mb-1" />
                                    <div className="text-xl font-black text-slate-700">{stats.clicked}</div>
                                    <div className="text-xs text-slate-500 font-medium">לחצו על קישורים</div>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-200">
                                    <MousePointerClick className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                                    <div className="text-xl font-black text-slate-700">{stats.totalClicks}</div>
                                    <div className="text-xs text-slate-500 font-medium">סך קליקים</div>
                                </div>
                            </div>
                        )}
                        {statsLoading && <p className="text-xs text-slate-400 flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> טוען מדידות...</p>}
                    </CardContent>
                </Card>
            )}

            {/* היסטוריית גיליונות */}
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><History className="w-5 h-5 text-teal-600" /></div>
                        גיליונות קודמים ({issues.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    {issues.length === 0 ? (
                        <p className="text-sm text-slate-400 text-center py-6">עדיין לא הופקו גיליונות</p>
                    ) : (
                        <div className="space-y-2">
                            {issues.map((issue) => (
                                <div key={issue.id} className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 flex-wrap">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-slate-900 text-white w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm">
                                            #{issue.issue_number}
                                        </div>
                                        <div>
                                            <div className="font-bold text-sm text-slate-900">{issue.title}</div>
                                            <div className="text-xs text-slate-400">{issue.date_text}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge className={issue.status === 'sent' ? 'bg-green-100 text-green-700 border-green-200 text-xs' : 'bg-amber-100 text-amber-700 border-amber-200 text-xs'}>
                                            {issue.status === 'sent' ? `נשלח ל-${issue.email_recipients_count || 0}` : 'טיוטה'}
                                        </Badge>
                                        <a href={issue.pdf_url} target="_blank" rel="noopener noreferrer">
                                            <Button variant="ghost" size="sm" className="h-8 text-teal-700 hover:bg-teal-50 font-bold">PDF</Button>
                                        </a>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 text-slate-600 font-bold"
                                            onClick={() => { setCurrentIssue(issue); setStats(null); setSendResult(null); }}
                                        >
                                            בחר
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <WhatsAppSendDialog
                open={whatsappOpen}
                onOpenChange={setWhatsappOpen}
                issue={currentIssue}
                whatsappNumbers={whatsappNumbers}
            />
        </div>
    );
}