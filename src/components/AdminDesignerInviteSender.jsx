import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Trash2, Send, CheckCircle, AlertCircle, Palette, Eye, History, ChevronDown, ChevronUp, Download, Search, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function AdminDesignerInviteSender() {
    const [invites, setInvites] = useState([{ name: '', email: '', alreadySent: false }]);
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState([]);
    const [showPreview, setShowPreview] = useState(false);
    const [sentInvites, setSentInvites] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [sendingFollowUp, setSendingFollowUp] = useState(null);
    const [followUpSentDates, setFollowUpSentDates] = useState({});

    useEffect(() => {
        loadSentInvites();
    }, []);

    const loadSentInvites = async () => {
        try {
            const invitesList = await base44.entities.DesignerInvite.list('-sent_date', 500);
            setSentInvites(invitesList || []);
        } catch (err) {
            console.warn('Failed to load designer invites:', err);
        }
    };

    const checkIfAlreadySent = (email) => {
        const invite = sentInvites.find(inv => inv.email.toLowerCase() === email.toLowerCase());
        return !!invite;
    };

    const downloadAsCSV = () => {
        if (sentInvites.length === 0) return;
        
        const headers = ['שם הגרפיקאי/ת', 'כתובת מייל', 'תאריך שליחה'];
        const rows = sentInvites.map(inv => [
            inv.name,
            inv.email,
            format(new Date(inv.sent_date), 'dd/MM/yyyy HH:mm', { locale: he })
        ]);
        
        const csvContent = '\uFEFF' + [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `היסטוריית_הזמנות_גרפיקאים_${format(new Date(), 'dd-MM-yyyy')}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const getDesignerInviteHtml = (name) => {
        const displayName = name || 'שם הגרפיקאי/ת';
        return `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.8; color: #333;">
                <p style="font-size: 16px;">שלום ${displayName},</p>
                
                <p>הוקם מיזם חדש בשם <strong>"פרסום המונים"</strong> – אינדקס עסקים ייעודי וחדשני למגזר החרדי.<br>
                👉 <a href="https://pirsum-hamonim.com/Home" style="color: #0d9488;">https://pirsum-hamonim.com/Home</a></p>

                <p>הרעיון: לתת לבעלי עסקים במה מכובדת, מקצועית ומרכזית – עם גלריית תמונות, המלצות, וכל המידע שהלקוח באמת מחפש, ולא רק "שורה" באינדקס רגיל.</p>

                <p>אנחנו פונים אליך כשותף להפצה:<br>
                במסגרת עבודתך עם בעלי עסקים, נשמח שתצרף את הלקוחות שלך למיזם, ותאפשר להם ליהנות מחשיפה איכותית – ובמקביל תחזק את המיתוג והנראות שלך מולם.</p>

                <p>🎯 <strong>מבצע השקה – 250 העסקים הראשונים:</strong><br>
                הרישום חינמי לחלוטין ל־3 חודשים, ולכן זו הזדמנות מצוינת עבורך לצרף כמה שיותר עסקים שאתה עובד איתם.</p>

                <p><strong>מה יוצא לך מזה?</strong></p>
                <ul style="padding-right: 20px;">
                    <li style="margin-bottom: 8px;">🎁 <strong>ערך מוסף משמעותי ללקוחות שלך</strong> – פרסום דיגיטלי איכותי במתנה.</li>
                    <li style="margin-bottom: 8px;">📢 <strong>קרדיט ומיתוג שלך</strong> – בכל דף עסק שתצרף, תופיע שורת קרדיט בולטת עם שמך ופרטי ההתקשרות שלך, לחשיפה רחבה מול בעלי עסקים נוספים.</li>
                    <li style="margin-bottom: 8px;">🚀 <strong>מינוף עסקי</strong> – כל עסק שתצרף מגדיל את החשיפה שלך ומייצר עבורך לידים פוטנציאליים חדשים.</li>
                </ul>

                <p>למעבר לאתר והתרשמות:<br>
                👉 <a href="https://pirsum-hamonim.com/Home" style="color: #0d9488; font-weight: bold; text-decoration: underline;">https://pirsum-hamonim.com/Home</a></p>

                <br>
                <p>בברכה,<br>צוות פרסום המונים</p>
                <p style="font-size: 14px; color: #0d9488; font-weight: bold;">נשמח לשמוע מכם – ניתן להשיב ישירות למייל זה.</p>
            </div>
        `;
    };

    const getFollowUpHtml = (name) => {
        const displayName = name || 'שם הגרפיקאי/ת';
        return `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.8; color: #333;">
                <p style="font-size: 16px;">שלום ${displayName},</p>

                <p>לפני מספר ימים שלחתי לך הצעה לשיתוף פעולה עם <strong>פרסום המונים</strong>, ורציתי לבדוק האם הייתה לך הזדמנות לעיין בה.</p>

                <p>אשמח לשמוע את דעתך – האם ההצעה מעניינת אותך? יש שאלות שמנעו ממך להגיב? אשמח לענות על כל שאלה ולמצוא ביחד את הדרך הנכונה להתקדם.</p>

                <p>אם עוד לא הספקת להיכנס לאתר, הנה הקישור:<br>
                👉 <a href="https://pirsum-hamonim.com" style="color: #0d9488; font-weight: bold;">https://pirsum-hamonim.com</a></p>

                <p>מחכה לתגובתך,<br>
                צוות פרסום המונים</p>

                <p style="font-size: 14px; color: #0d9488; font-weight: bold;">ניתן להשיב ישירות למייל זה.</p>
            </div>
        `;
    };

    const handleSendFollowUp = async (inv) => {
        setSendingFollowUp(inv.id);
        try {
            await sendEmailViaResend({
                to: inv.email,
                subject: `המשך שיחה – הצעת שיתוף פעולה עם פרסום המונים`,
                html: getFollowUpHtml(inv.name),
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com',
                raw_html: true
            });
            setFollowUpSentDates(prev => ({ ...prev, [inv.id]: new Date() }));
        } catch (err) {
            console.error('Failed to send follow-up:', err);
        } finally {
            setSendingFollowUp(null);
        }
    };

    const handleChange = (index, field, value) => {
        const newInvites = [...invites];
        newInvites[index][field] = value;

        if (field === 'email') {
            newInvites[index].alreadySent = checkIfAlreadySent(value);
        }

        setInvites(newInvites);
    };

    const addRow = () => {
        setInvites([...invites, { name: '', email: '', alreadySent: false }]);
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

        const validInvites = invites.filter(inv => inv.name.trim() && inv.email.trim());
        
        if (validInvites.length === 0) {
            setResults([{ success: false, message: 'לא הוזנו פרטים תקינים' }]);
            setIsLoading(false);
            return;
        }

        const newResults = [];

        for (const invite of validInvites) {
            try {
                await sendEmailViaResend({
                    to: invite.email,
                    subject: "הצעה לשיתוף פעולה (ללא עלות) – מיזם 'פרסום המונים'",
                    html: getDesignerInviteHtml(invite.name),
                    from_name: 'צוות פרסום המונים',
                    reply_to: 'info@pirsum-hamonim.com',
                    raw_html: true
                });
                
                // שמור בהיסטוריה
                await base44.entities.DesignerInvite.create({
                    name: invite.name,
                    email: invite.email,
                    sent_date: new Date().toISOString()
                });

                newResults.push({ 
                    success: true, 
                    message: `✅ נשלח בהצלחה ל-${invite.name} (${invite.email})` 
                });
            } catch (err) {
                console.error(`Failed to send to ${invite.email}:`, err);
                newResults.push({ 
                    success: false, 
                    message: `❌ שגיאה בשליחה ל-${invite.name} (${invite.email})` 
                });
            }
        }

        setResults(newResults);
        
        const allSuccess = newResults.every(r => r.success);
        if (allSuccess) {
            setInvites([{ name: '', email: '', alreadySent: false }]);
        }
        
        await loadSentInvites();
        setIsLoading(false);
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-slate-900">
                    <div className="bg-purple-50 p-2 rounded-lg border border-purple-100 shadow-sm">
                        <Palette className="w-5 h-5 text-purple-600" />
                    </div>
                    הצעת שת"פ לגרפיקאים/פרסומאים
                </CardTitle>
                <div className="flex items-center justify-between">
                    <CardDescription>
                        שליחת הצעה לשיתוף פעולה לגרפיקאים ומשרדי פרסום
                    </CardDescription>
                    <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowPreview(true)}
                        className="text-purple-600 border-purple-200 hover:bg-purple-50"
                    >
                        <Eye className="w-4 h-4 ml-2" />
                        תצוגה מקדימה
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-3">
                        <div className="grid grid-cols-12 gap-2 text-sm font-semibold text-gray-700">
                            <div className="col-span-5">שם מלא / שם העסק</div>
                            <div className="col-span-6">כתובת מייל</div>
                            <div className="col-span-1"></div>
                        </div>
                        
                        {invites.map((invite, index) => (
                            <div key={index} className="space-y-1">
                                <div className="grid grid-cols-12 gap-2 items-center">
                                    <Input
                                        placeholder="שם הגרפיקאי/ת..."
                                        value={invite.name}
                                        onChange={(e) => handleChange(index, 'name', e.target.value)}
                                        className="col-span-5"
                                        disabled={isLoading}
                                    />
                                    <div className="col-span-6">
                                        <Input
                                            type="email"
                                            placeholder="email@example.com"
                                            value={invite.email}
                                            onChange={(e) => handleChange(index, 'email', e.target.value)}
                                            className={invite.alreadySent ? 'border-orange-400 bg-orange-50' : ''}
                                            style={{ direction: 'ltr', textAlign: 'left' }}
                                            disabled={isLoading}
                                        />
                                        {invite.alreadySent && (
                                            <p className="text-orange-600 text-xs flex items-center gap-1 mt-1">
                                                <AlertCircle className="w-3 h-3" />
                                                כתובת זו כבר קיבלה הזמנה בעבר
                                            </p>
                                        )}
                                    </div>
                                    <div className="col-span-1 flex justify-center">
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
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-900/10"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin ml-2" />
                                שולח הצעות...
                            </>
                        ) : (
                            <>
                                <Send className="w-5 h-5 ml-2" />
                                שלח הצעות לשת"פ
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
                            <div className="relative">
                                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <Input
                                    placeholder="חיפוש לפי שם או מייל..."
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
                                            return (inv.name && inv.name.toLowerCase().includes(search)) ||
                                                   inv.email.toLowerCase().includes(search);
                                        })
                                        .map((inv, index) => (
                                    <div key={index} className="flex justify-between items-center gap-3 p-3 rounded-lg bg-gray-50">
                                        <div className="flex-1">
                                            <p className="font-medium text-gray-800">{inv.name || 'ללא שם'}</p>
                                            <p className="text-sm text-gray-500" style={{ direction: 'ltr', textAlign: 'left' }}>{inv.email}</p>
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap justify-end">
                                            <div className="text-xs text-gray-400">
                                                {format(new Date(inv.sent_date), 'd MMM yyyy', { locale: he })}
                                            </div>
                                            {followUpSentDates[inv.id] && (
                                                <div className="text-xs text-purple-500">
                                                    מעקב: {format(followUpSentDates[inv.id], 'd MMM yyyy HH:mm', { locale: he })}
                                                </div>
                                            )}
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleSendFollowUp(inv)}
                                                disabled={sendingFollowUp === inv.id}
                                                className="text-purple-600 border-purple-200 hover:bg-purple-50 text-xs"
                                            >
                                                {sendingFollowUp === inv.id ? (
                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <RefreshCw className="w-3 h-3 ml-1" />
                                                )}
                                                מעקב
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
            
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>תצוגה מקדימה של המייל</DialogTitle>
                        <DialogDescription>
                            כך יראה המייל שישלח לגרפיקאים (השם יוחלף אוטומטית)
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4 p-4 border rounded-lg bg-gray-50 overflow-hidden">
                        <div 
                            className="bg-white p-4 rounded shadow-sm"
                            dangerouslySetInnerHTML={{ __html: getDesignerInviteHtml('ישראל ישראלי') }} 
                        />
                    </div>
                </DialogContent>
            </Dialog>
        </Card>
    );
}