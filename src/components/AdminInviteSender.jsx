import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { h1, h2, p, list, button, notice, divider, signature } from '@/lib/mchadashEmail';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Trash2, Send, CheckCircle, AlertCircle, Mail, History, ChevronDown, ChevronUp, Phone, Download, Ban, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function AdminInviteSender() {
    const [invites, setInvites] = useState([{ businessName: '', email: '', phone: '', alreadySent: false, isBlocked: false }]);
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState([]);
    const [sentInvites, setSentInvites] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeBusinessCount, setActiveBusinessCount] = useState(130);

    useEffect(() => {
        (async () => {
            await loadSentInvites();
            await loadActiveBusinessCount();
        })();
    }, []);

    // retry פשוט עם exponential backoff על Rate limit (429)
    const withRetry = async (fn, retries = 4) => {
        for (let i = 0; i < retries; i++) {
            try {
                return await fn();
            } catch (err) {
                const msg = err?.message || '';
                const isRateLimit = msg.includes('Rate limit') || err?.response?.status === 429;
                if (isRateLimit && i < retries - 1) {
                    await new Promise(r => setTimeout(r, 1000 * Math.pow(2, i)));
                } else {
                    throw err;
                }
            }
        }
    };

    const loadActiveBusinessCount = async () => {
        try {
            const businesses = await withRetry(() => base44.entities.Business.filter({ is_active: true }, '-created_date', 500));
            if (businesses?.length) setActiveBusinessCount(businesses.length);
        } catch (err) {
            console.warn('Failed to load active business count:', err?.message);
        }
    };

    const loadSentInvites = async () => {
        try {
            const invitesList = await withRetry(() => base44.entities.BusinessInvite.list('-sent_date', 200));
            setSentInvites(invitesList || []);
        } catch (err) {
            console.warn('Failed to load sent invites:', err?.message);
        }
    };

    const sendFollowUpEmail = async (invite) => {
        try {
            await sendEmailViaResend({
                to: invite.email,
                subject: `${invite.business_name} - פנייה מצוות מ׳חדש`,
                html: [
                    h1(`שלום ${invite.business_name},`),
                    p('שלחנו אליכם לאחרונה הזמנה להצטרף למיזם מ׳חדש ונראה שטרם הצטרפתם.'),
                    p('כצוות המיזם, חשוב לנו להבין ולשפר, ולכן נשמח אם תוכלו לשתף אותנו:'),
                    list([
                        'מה הסיבה שטרם הצטרפתם?',
                        'האם יש משהו שלא היה ברור לגבי המיזם?',
                        'איך נוכל לעזור או להסיר חסמים?',
                    ]),
                    p('<strong>המשוב שלכם חשוב לנו מאוד ויעזור לנו לשפר את השירות ולסייע לעסקים נוספים.</strong>'),
                    h2('מהו מ׳חדש?'),
                    p('מ׳חדש היא קהילה של עסקים חרדיים שמפרסמים אחד את השני. אתם שולחים פרסום ל-7 אנשי קשר בחודש, ובתמורה - העסק שלכם מוצג באתר ומקבל חשיפה רחבה.'),
                    p('<strong>כך המיזם מקדם את העסק שלכם:</strong>'),
                    list([
                        'דף עסק מעוצב ומפורט באתר',
                        'חשיפה לקהל היעד הרלוונטי',
                        'אפשרות קבלת פניות ישירות מלקוחות',
                        'עלות מינימלית (רק 13₪ לחודש לאחר 3 חודשים חינם)',
                    ]),
                    button(`${window.location.origin}${createPageUrl("Dashboard")}`, 'הצטרפו עכשיו בחינם!'),
                    notice('תודה מראש על כל תשובה שתסייע להצלחת המיזם ולשיפור השירות שלנו.', undefined, 'blue'),
                    signature(),
                    p(`לפרטים נוספים: <a href="${window.location.origin}${createPageUrl("Home")}" style="color: #11457a; text-decoration: none;">אתר מ׳חדש</a>`, { muted: true, small: true }),
                ].join(''),
                from_name: 'צוות מ׳חדש'
            });
            
            // שמור תאריך שליחת המעקב
            await base44.entities.BusinessInvite.update(invite.id, {
                follow_up_sent_date: new Date().toISOString()
            });
            
            await loadSentInvites(); // רענן את ההיסטוריה
            alert(`✅ נשלח מייל מעקב ל-${invite.business_name} (${invite.email})`);
        } catch (error) {
            console.error('Failed to send follow-up email:', error);
            alert(`❌ שגיאה בשליחת מייל מעקב ל-${invite.email}`);
        }
    };

    const checkIfAlreadySent = (email) => {
        const invite = sentInvites.find(inv => inv.email.toLowerCase() === email.toLowerCase());
        return invite ? { sent: true, blocked: invite.is_blocked || false } : { sent: false, blocked: false };
    };

    const toggleBlockEmail = async (invite) => {
        try {
            await base44.entities.BusinessInvite.update(invite.id, {
                is_blocked: !invite.is_blocked
            });
            await loadSentInvites();
        } catch (error) {
            console.error('Failed to toggle block status:', error);
            alert('❌ שגיאה בעדכון סטטוס החסימה');
        }
    };

    const downloadAsCSV = () => {
        if (sentInvites.length === 0) return;
        
        const headers = ['שם העסק', 'כתובת מייל', 'טלפון', 'תאריך שליחה'];
        const rows = sentInvites.map(inv => [
            inv.business_name,
            inv.email,
            inv.phone || '',
            format(new Date(inv.sent_date), 'dd/MM/yyyy HH:mm', { locale: he })
        ]);
        
        const csvContent = '\uFEFF' + [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `היסטוריית_הזמנות_${format(new Date(), 'dd-MM-yyyy')}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleChange = (index, field, value) => {
        const newInvites = [...invites];
        newInvites[index][field] = value;
        
        if (field === 'email') {
            const checkResult = checkIfAlreadySent(value);
            newInvites[index].alreadySent = checkResult.sent;
            newInvites[index].isBlocked = checkResult.blocked;
        }
        
        setInvites(newInvites);
    };

    const addRow = () => {
        setInvites([...invites, { businessName: '', email: '', phone: '', alreadySent: false, isBlocked: false }]);
    };

    const removeRow = (index) => {
        if (invites.length > 1) {
            setInvites(invites.filter((_, i) => i !== index));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setResults([]);

        const validInvites = invites.filter(inv => inv.businessName.trim() && inv.email.trim() && !inv.isBlocked);
        
        const blockedInvites = invites.filter(inv => inv.isBlocked && inv.email.trim());
        
        if (validInvites.length === 0) {
            const msg = blockedInvites.length > 0 ? 'כל המיילים שהוזנו חסומים ולא ניתן לשלוח להם' : 'לא הוזנו פרטים תקינים';
            setResults([{ success: false, message: msg }]);
            setIsLoading(false);
            return;
        }

        const newResults = [];
        const unsubscribedInvites = [];

        for (const invite of validInvites) {
            try {
                const result = await sendEmailViaResend({
                    to: invite.email,
                    subject: `${invite.businessName} - הזמנה להצטרף לאתר פרסום עסקים ונותני שירות לציבור החרדי`,
                    html: [
                        h1(`שלום ${invite.businessName}!`),
                        p('אנחנו שמחים להזמין אתכם להצטרף ל<strong>מ׳חדש</strong> - אתר חדשני לפרסום עסקים ונותני שירות לציבור החרדי.'),
                        notice('<strong>200 העסקים הראשונים מקבלים 2 חודשים חינם!</strong>'),
                        h2('מה תקבלו?'),
                        list([
                            '<strong>דף עסק מעוצב באתר</strong> - פרופיל מקצועי המציג את העסק שלכם',
                            '<strong>חשיפה לקהל היעד שלכם</strong> - הגעה ממוקדת לציבור הרלוונטי',
                            '<strong>אפשרות קבלת פניות מלקוחות</strong> - ממשק פשוט לתקשורת עם לקוחות',
                            '<strong>איסוף המלצות מלקוחות</strong> - בניית מוניטין דרך המלצות אמיתיות',
                            `<strong>הופעה בחיפוש בגוגל</strong> - כשמחפשים את "${invite.businessName}" בגוגל, העסק שלכם יופיע כאתר מקצועי`,
                        ]),
                        h2('מה זה מ׳חדש?'),
                        p('מ׳חדש הוא אתר לפרסום עסקים ונותני שירות לציבור החרדי, המבוסס על פרסום הדדי בין בעלי עסקים.<br>כל עסק שמצטרף – נהנה מחשיפה רחבה יותר, בזכות כך שכולם מפרסמים יחד אחד את השני.'),
                        p(`<strong>הצטרפו ל-${activeBusinessCount}+ עסקים שכבר מפרסמים במ׳חדש!</strong>`, { center: true }),
                        button(`${window.location.origin}${createPageUrl("Dashboard")}`, 'הצטרפו עכשיו בחינם!'),
                        button(`${window.location.origin}${createPageUrl("Home")}`, 'לחצו כאן לצפייה בעסקים שכבר הצטרפו', 'outline'),
                        divider(),
                        h2('הצטרפו לקהילת העסקים ונותני השירות לציבור החרדי'),
                        p(`מ׳חדש - מאגר עסקים ונותני שירות למגזר החרדי<br><a href="${window.location.origin}${createPageUrl("About")}" style="color: #11457a; text-decoration: none;">קראו עוד</a> | <a href="${window.location.origin}${createPageUrl("Contact")}" style="color: #11457a; text-decoration: none;">צרו קשר</a>`, { muted: true, small: true, center: true }),
                    ].join(''),
                    from_name: 'מ׳חדש'
                });

                // בדיקה אם המייל ביטל הרשמה
                if (result?.data?.status === 'unsubscribed') {
                    unsubscribedInvites.push(invite);
                    newResults.push({ 
                        success: false, 
                        message: `⚠️ ${invite.businessName} (${invite.email}) - ביטל הרשמה, המייל לא נשלח` 
                    });
                    continue;
                }

                // שמור בהיסטוריה רק אם המייל נשלח בהצלחה
                await base44.entities.BusinessInvite.create({
                    business_name: invite.businessName,
                    email: invite.email,
                    phone: invite.phone || '',
                    sent_date: new Date().toISOString()
                });
                
                newResults.push({ 
                    success: true, 
                    message: `✅ נשלח בהצלחה ל-${invite.businessName} (${invite.email})` 
                });
            } catch (err) {
                console.error(`Failed to send to ${invite.email}:`, err);
                newResults.push({ 
                    success: false, 
                    message: `❌ שגיאה בשליחה ל-${invite.businessName} (${invite.email})` 
                });
            }
        }

        setResults(newResults);
        
        // הוסף הודעות על מיילים חסומים שדולגו
        blockedInvites.forEach(inv => {
            newResults.push({
                success: false,
                message: `🚫 ${inv.businessName} (${inv.email}) - מייל חסום, לא נשלח`
            });
        });
        
        setResults(newResults);
        
        // נקה את הטופס אם כל השליחות הצליחו
        const allSuccess = newResults.every(r => r.success);
        if (allSuccess) {
            setInvites([{ businessName: '', email: '', phone: '', alreadySent: false, isBlocked: false }]);
        }
        
        // רענן את ההיסטוריה
        await loadSentInvites();
        
        setIsLoading(false);
    };

    return (
        <Card>
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-slate-900">
                    <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                        <Mail className="w-5 h-5 text-teal-600" />
                    </div>
                    שליחת הזמנות לעסקים
                </CardTitle>
                <CardDescription>
                    שלח הזמנות מעוצבות לעסקים ונותני שירות להצטרף למ׳חדש
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-3">
                        <div className="hidden grid-cols-12 gap-2 text-sm font-semibold text-gray-700 sm:grid">
                            <div className="sm:col-span-4">שם העסק</div>
                            <div className="sm:col-span-4">כתובת מייל</div>
                            <div className="sm:col-span-3">טלפון (לבירורים)</div>
                            <div className="col-span-1"></div>
                        </div>
                        
                        {invites.map((invite, index) => (
                            <div key={index} className="space-y-1">
                                <div className="grid grid-cols-1 gap-2 items-center rounded-xl border border-slate-200 p-3 sm:grid-cols-12 sm:border-0 sm:p-0">
                                    <Input
                                        placeholder="שם העסק..."
                                        value={invite.businessName}
                                        onChange={(e) => handleChange(index, 'businessName', e.target.value)}
                                        className="sm:col-span-4"
                                        disabled={isLoading}
                                    />
                                    <div className="relative sm:col-span-4">
                                        <Input
                                            type="email"
                                            placeholder="email@example.com"
                                            value={invite.email}
                                            onChange={(e) => handleChange(index, 'email', e.target.value)}
                                            className={`${invite.isBlocked ? 'border-red-500 bg-red-50' : invite.alreadySent ? 'border-orange-400 bg-orange-50' : ''}`}
                                            style={{ direction: 'ltr', textAlign: 'left' }}
                                            disabled={isLoading}
                                        />
                                    </div>
                                    <Input
                                        type="tel"
                                        placeholder="050-1234567"
                                        value={invite.phone}
                                        onChange={(e) => handleChange(index, 'phone', e.target.value)}
                                        className="sm:col-span-3"
                                        style={{ direction: 'ltr', textAlign: 'left' }}
                                        disabled={isLoading}
                                    />
                                    <div className="flex justify-end sm:col-span-1 sm:justify-center">
                                        {invites.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeRow(index)}
                                                disabled={isLoading}
                                            >
                                                <Trash2 className="w-4 h-4 text-red-500" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                {invite.isBlocked ? (
                                    <p className="text-red-600 text-xs flex items-center gap-1 font-semibold">
                                        <Ban className="w-3 h-3" />
                                        מייל זה חסום - לא ניתן לשלוח הזמנה
                                    </p>
                                ) : invite.alreadySent ? (
                                    <p className="text-orange-600 text-xs flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" />
                                        כתובת זו כבר קיבלה הזמנה בעבר
                                    </p>
                                ) : null}
                            </div>
                        ))}
                    </div>
                    
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addRow}
                        disabled={isLoading}
                        className="w-full"
                    >
                        <Plus className="w-4 h-4 ml-2" />
                        הוסף שורה
                    </Button>
                    
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl shadow-lg shadow-slate-900/10"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin ml-2" />
                                שולח הזמנות...
                            </>
                        ) : (
                            <>
                                <Send className="w-5 h-5 ml-2" />
                                שלח הזמנות
                            </>
                        )}
                    </Button>
                    
                    {results.length > 0 && (
                        <div className="space-y-2 mt-4">
                            {results.map((result, index) => (
                                <div 
                                    key={index} 
                                    className={`p-3 rounded-lg flex items-center gap-2 ${
                                        result.success 
                                            ? 'bg-green-50 border border-green-200 text-green-800' 
                                            : 'bg-red-50 border border-red-200 text-red-800'
                                    }`}
                                >
                                    {result.success ? (
                                        <CheckCircle className="w-5 h-5 flex-shrink-0" />
                                    ) : (
                                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                    )}
                                    <span className="text-sm">{result.message}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </form>

                {/* היסטוריית שליחות */}
                <div className="mt-6 border-t pt-4">
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            onClick={() => setShowHistory(!showHistory)}
                            className="flex-1 flex items-center justify-between"
                        >
                            <div className="flex items-center gap-2">
                                <History className="w-5 h-5" />
                                <span>היסטוריית הזמנות ({sentInvites.length})</span>
                            </div>
                            {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                        {sentInvites.length > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={downloadAsCSV}
                                className="flex items-center gap-1"
                            >
                                <Download className="w-4 h-4" />
                                הורד כ-Excel
                            </Button>
                        )}
                    </div>
                    
                    {showHistory && (
                        <div className="mt-4 space-y-3">
                            {/* שורת חיפוש */}
                            <div className="relative">
                                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <Input
                                    placeholder="חיפוש לפי שם עסק, מייל או טלפון..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pr-10"
                                />
                            </div>
                            
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                                {sentInvites.length === 0 ? (
                                    <p className="text-gray-500 text-center text-sm py-4">אין הזמנות שנשלחו עדיין</p>
                                ) : (
                                    sentInvites
                                        .filter(inv => {
                                            if (!searchTerm.trim()) return true;
                                            const search = searchTerm.toLowerCase();
                                            return inv.business_name.toLowerCase().includes(search) ||
                                                   inv.email.toLowerCase().includes(search) ||
                                                   (inv.phone && inv.phone.includes(search));
                                        })
                                        .map((inv, index) => (
                                    <div key={index} className={`flex flex-wrap justify-between items-center gap-3 p-3 rounded-lg ${inv.is_blocked ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                                        <div className="flex items-start gap-3 flex-1">
                                            <div className="pt-1">
                                                <Checkbox
                                                    checked={inv.is_blocked || false}
                                                    onCheckedChange={() => toggleBlockEmail(inv)}
                                                    className={inv.is_blocked ? 'border-red-500' : ''}
                                                />
                                            </div>
                                            <div className="flex-1">
                                                <p className={`font-medium ${inv.is_blocked ? 'text-red-800 line-through' : 'text-gray-800'}`}>
                                                    {inv.business_name}
                                                    {inv.is_blocked && <span className="text-red-600 text-xs mr-2">🚫 חסום</span>}
                                                </p>
                                                <p className={`text-sm ${inv.is_blocked ? 'text-red-600' : 'text-gray-500'}`} style={{ direction: 'ltr', textAlign: 'left' }}>{inv.email}</p>
                                                {inv.phone && (
                                                    <p className={`text-sm flex items-center gap-1 mt-1 ${inv.is_blocked ? 'text-red-600' : 'text-purple-600'}`}>
                                                        <Phone className="w-3 h-3" />
                                                        <span style={{ direction: 'ltr' }}>{inv.phone}</span>
                                                    </p>
                                                )}
                                                {inv.follow_up_sent_date && (
                                                    <p className={`text-xs mt-1 ${inv.is_blocked ? 'text-red-600' : 'text-blue-600'}`}>
                                                        ✉️ מייל מעקב נשלח: {format(new Date(inv.follow_up_sent_date), 'd MMM yyyy', { locale: he })}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant="outline" className="text-xs">
                                                {format(new Date(inv.sent_date), 'd MMM yyyy', { locale: he })}
                                            </Badge>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => sendFollowUpEmail(inv)}
                                                disabled={inv.is_blocked}
                                                className={inv.is_blocked ? 'border-gray-300 text-gray-400 cursor-not-allowed' : 'border-blue-300 text-blue-700 hover:bg-blue-50'}
                                            >
                                                <Mail className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                        ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}