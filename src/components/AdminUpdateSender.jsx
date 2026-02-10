import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, Send, Loader2, Users } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from 'sonner';

export default function AdminUpdateSender() {
    const [isLoading, setIsLoading] = useState(false);
    const [recipientCount, setRecipientCount] = useState(0);
    const [isCounting, setIsCounting] = useState(true);

    useEffect(() => {
        const countRecipients = async () => {
            try {
                // שליפת משתמשים והזמנות כדי לתת אומדן מדויק
                const [invites, users] = await Promise.all([
                    base44.entities.BusinessInvite.list(undefined, 10000),
                    base44.entities.User.list(undefined, 10000)
                ]);

                const uniqueEmails = new Set([
                    ...(invites?.map(i => i.email.toLowerCase()) || []),
                    ...(users?.map(u => u.email.toLowerCase()) || [])
                ]);
                
                setRecipientCount(uniqueEmails.size);
            } catch (error) {
                console.error("Error counting recipients:", error);
            } finally {
                setIsCounting(false);
            }
        };
        countRecipients();
    }, []);

    const [user, setUser] = useState(null);
    const [isTestLoading, setIsTestLoading] = useState(false);

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    const handleSendUpdate = async () => {
        setIsLoading(true);
        try {
            const response = await base44.functions.invoke('sendUpgradeAnnouncement', {});
            
            if (response.data.success) {
                toast.success(`המייל נשלח בהצלחה ל-${response.data.sent} נמענים!`);
                if (response.data.failed > 0) {
                    toast.warning(`${response.data.failed} שליחות נכשלו.`);
                }
            } else {
                toast.error('אירעה שגיאה בשליחת המיילים');
            }
        } catch (error) {
            console.error("Failed to send update:", error);
            toast.error('שגיאה בתקשורת עם השרת');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendTest = async () => {
        if (!user?.email) {
            toast.error("לא ניתן לזהות את כתובת המייל שלך");
            return;
        }
        
        setIsTestLoading(true);
        try {
            const response = await base44.functions.invoke('sendUpgradeAnnouncement', { testEmail: user.email });
            
            if (response.data.success) {
                toast.success(`מייל בדיקה נשלח בהצלחה ל-${user.email}`);
            } else {
                toast.error('אירעה שגיאה בשליחת המייל');
            }
        } catch (error) {
            console.error("Failed to send test email:", error);
            toast.error('שגיאה בתקשורת עם השרת');
        } finally {
            setIsTestLoading(false);
        }
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
                <CardTitle className="flex items-center gap-2 text-xl font-bold">
                    <Sparkles className="w-5 h-5 text-teal-400" />
                    עדכון שדרוג מערכת
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">שליחת עדכון על העיצוב החדש</h3>
                        <p className="text-slate-600 max-w-xl">
                            שלח מייל חגיגי לכל המשתמשים והעסקים שהוזמנו ({isCounting ? 'מחשב...' : recipientCount} נמענים).
                            המייל מעדכן על העיצוב החדש ומזמין אותם להיכנס למערכת.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <Button 
                            variant="outline"
                            onClick={handleSendTest}
                            disabled={isTestLoading || !user}
                            className="py-6 px-6 rounded-xl border-slate-200 hover:bg-slate-50"
                        >
                            {isTestLoading ? (
                                <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                            ) : (
                                <Send className="w-5 h-5 ml-2 text-slate-500" />
                            )}
                            שלח לי דוגמא
                        </Button>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button 
                                    className="bg-teal-600 hover:bg-teal-700 text-white font-bold py-6 px-8 rounded-xl shadow-lg shadow-teal-900/10 transition-all hover:-translate-y-1"
                                    disabled={isLoading || isCounting || recipientCount === 0}
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                                            שולח...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-5 h-5 ml-2" />
                                            שלח עדכון לכולם
                                        </>
                                    )}
                                </Button>
                            </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                            <AlertDialogHeader>
                                <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    פעולה זו תשלח מייל ל-{recipientCount} משתמשים ומוזמנים (לאחר סינון כפילויות).
                                    <br /><br />
                                    <strong>נושא המייל:</strong> התחדשנו! עיצוב חדש ושדרוג חווית השימוש בפרסום המונים
                                    <br />
                                    המייל מכיל הסבר על השדרוג וכפתור כניסה לאתר החדש.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction onClick={handleSendUpdate} className="bg-teal-600 hover:bg-teal-700">
                                    כן, שלח עכשיו
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>
                
                <div className="mt-6 bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center gap-3 text-sm text-slate-600">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>המערכת תסנן אוטומטית כפילויות ותשלח רק עותק אחד לכל כתובת מייל.</span>
                </div>
            </CardContent>
        </Card>
    );
}