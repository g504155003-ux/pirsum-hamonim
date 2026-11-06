import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Mail, Check, X } from 'lucide-react';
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
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function AdminContactMessages() {
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadMessages = async () => {
        try {
            setIsLoading(true);
            const allMessages = await base44.entities.ContactMessage.filter({ status: 'pending' }, '-sent_date');
            setMessages(Array.isArray(allMessages) ? allMessages : []);
        } catch (error) {
            console.error("Failed to load messages:", error);
            setMessages([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadMessages();
    }, []);

    const handleApprove = async (message) => {
        try {
            // מאתרים את כתובת בעל העסק בזמן אמת מכרטיס העסק — ולא מהעותק שנשמר בעת שליחת ההודעה
            const businessRecord = message.business_id
                ? await base44.entities.Business.get(message.business_id).catch(() => null)
                : null;
            const ownerEmail = (businessRecord?.owner_email || '').trim();

            if (!ownerEmail) {
                alert('לא הוגדר מייל לבעל העסק בכרטיס העסק. עדכן את שדה "מייל בעל העסק" בעסק ונסה שוב.');
                return;
            }

            // שליחת המייל לבעל העסק
            const response = await sendEmailViaResend({
                to: ownerEmail,
                subject: `הודעה חדשה מלקוח פוטנציאלי - ${message.business_name}`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #0f172a;">קיבלת הודעה חדשה מאתר פרסום המונים</h2>
                        <p>לקוח פוטנציאלי שלח אליך הודעה לגבי העסק שלך: <strong>${message.business_name}</strong></p>
                        <hr>
                        <p><strong>שם השולח:</strong> ${message.sender_name}</p>
                        <p><strong>אימייל השולח:</strong> ${message.sender_email}</p>
                        <p><strong>תוכן ההודעה:</strong></p>
                        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 15px 0; color: #334155;">
                            ${message.message.replace(/\n/g, '<br>')}
                        </div>
                        <hr>
                        <p>תוכל להשיב לשולח ישירות במייל: <a href="mailto:${message.sender_email}" style="color: #0d9488; text-decoration: none;">${message.sender_email}</a></p>
                        <p style="font-size: 12px; color: #666; margin-top: 20px;">💡 טיפ: לחיצה על "תשובה" תשלח את המייל ישירות ללקוח.</p>
                    </div>
                `,
                from_name: 'פרסום המונים - הודעת לקוח',
                reply_to: message.sender_email
            });

            const result = response?.data || response;

            // בדיקה שהשליחה הצליחה באמת
            if (!result || result.success === false) {
                const errMsg = result?.error || 'שגיאה לא ידועה משרת האימייל';
                console.error("Email sending failed:", errMsg);
                alert(`שליחת המייל נכשלה: ${errMsg}`);
                return;
            }

            // עדכון סטטוס ההודעה — רק אחרי שהשליחה הצליחה
            await base44.entities.ContactMessage.update(message.id, {
                status: 'approved',
                approved_date: new Date().toISOString(),
                business_owner_email: ownerEmail,
                business_name: businessRecord?.name || message.business_name
            });

            // שליחת אישור לשולח ההודעה שההודעה שלו הועברה לבעל העסק
            try {
                await sendEmailViaResend({
                    to: message.sender_email,
                    subject: `ההודעה ששלחת לעסק "${message.business_name}" הועברה לבעל העסק ✔`,
                    html: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.7; color: #334155;">
                            <h2 style="color: #0f172a;">שלום ${message.sender_name},</h2>
                            <p>ההודעה ששלחת דרך אתר <strong>פרסום המונים</strong> הועברה בהצלחה לבעל העסק <strong>${message.business_name}</strong> והיא ממתינה למענה מצידו.</p>
                            <hr>
                            <p><strong>פרטי העסק:</strong></p>
                            <ul>
                                <li><strong>שם העסק:</strong> ${message.business_name}</li>
                                <li><strong>מייל בעל העסק:</strong> <a href="mailto:${ownerEmail}" style="color: #0d9488; text-decoration: none;">${ownerEmail}</a></li>
                            </ul>
                            <p><strong>תוכן ההודעה ששלחת:</strong></p>
                            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 15px 0;">
                                ${message.message.replace(/\n/g, '<br>')}
                            </div>
                            <hr>
                            <p>💡 <strong>חשוב לדעת:</strong> אם לא קיבלת מענה מבעל העסק, מומלץ לפנות אליו ישירות מהמייל האישי שלך או ליצור קשר טלפוני.</p>
                            <p>לצורך כך, זו כתובת המייל של בעל העסק: <a href="mailto:${ownerEmail}" style="color: #0d9488; text-decoration: none; font-weight: bold;">${ownerEmail}</a></p>
                            <p style="font-size: 12px; color: #666; margin-top: 20px;">מייל זה נשלח ממערכת פרסום המונים — העסקים של הקהילה</p>
                        </div>
                    `,
                    from_name: 'פרסום המונים',
                    reply_to: ownerEmail
                });
            } catch (senderError) {
                console.error("Failed to send confirmation to sender:", senderError);
            }

            await loadMessages();
        } catch (error) {
            console.error("Failed to approve message:", error);
            alert("שגיאה באישור ההודעה: " + (error?.message || error));
        }
    };

    const handleReject = async (messageId) => {
        try {
            await base44.entities.ContactMessage.update(messageId, {
                status: 'rejected',
                approved_date: new Date().toISOString()
            });
            await loadMessages();
        } catch (error) {
            console.error("Failed to reject message:", error);
            alert("שגיאה בדחיית ההודעה.");
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-8 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-purple-500" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-slate-900">
                    <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                        <Mail className="w-5 h-5 text-teal-600" />
                    </div>
                    הודעות לעסקים ממתינות לאישור
                    <Badge variant="secondary" className="text-lg bg-teal-50 text-teal-700 hover:bg-teal-100">{messages.length}</Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {messages.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">אין הודעות ממתינות</p>
                ) : (
                    <div className="space-y-4">
                        {messages.map(message => (
                            <div key={message.id} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex justify-between items-start gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <h3 className="font-bold text-lg text-gray-800">{message.business_name}</h3>
                                            <Badge className="bg-orange-100 text-orange-800">ממתין</Badge>
                                        </div>
                                        
                                        <div className="space-y-2 mb-3">
                                            <p className="text-sm text-gray-600">
                                                <strong>מאת:</strong> {message.sender_name} ({message.sender_email})
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                <strong>לעסק של:</strong> {message.business_owner_email}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                <strong>נשלח בתאריך:</strong> {format(new Date(message.sent_date), 'd בMMMM yyyy, HH:mm', { locale: he })}
                                            </p>
                                        </div>
                                        
                                        <div className="bg-white border rounded-lg p-3 mt-3">
                                            <p className="text-sm font-semibold text-gray-700 mb-2">תוכן ההודעה:</p>
                                            <p className="text-sm text-gray-800 whitespace-pre-wrap">{message.message}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-col gap-2 flex-shrink-0">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                                                    <Check className="w-4 h-4 ml-2" />
                                                    אשר ושלח
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent dir="rtl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>אישור והעברת הודעה</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        האם אתה בטוח שברצונך לאשר ולשלוח את ההודעה הזו לבעל העסק?
                                                        <br />
                                                        ההודעה תישלח למייל בעל העסק המוגדר בכרטיס העסק.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                    <AlertDialogAction 
                                                        onClick={() => handleApprove(message)} 
                                                        className="bg-green-600 hover:bg-green-700"
                                                    >
                                                        אשר ושלח
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                        
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="sm" variant="destructive">
                                                    <X className="w-4 h-4 ml-2" />
                                                    דחה
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent dir="rtl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>דחיית הודעה</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        האם אתה בטוח שברצונך לדחות את ההודעה הזו?
                                                        <br />
                                                        ההודעה לא תישלח לבעל העסק.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                    <AlertDialogAction 
                                                        onClick={() => handleReject(message.id)} 
                                                        className="bg-red-600 hover:bg-red-700"
                                                    >
                                                        דחה
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}