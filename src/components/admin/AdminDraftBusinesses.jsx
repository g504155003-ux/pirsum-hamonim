import React, { useState, Suspense, lazy } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, Trash2, Loader2, CheckCircle2, Eye, Check } from 'lucide-react';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { getBusinessOwnerEmail } from '@/lib/businessSubscriptionUtils';
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const BusinessForm = lazy(() => import('@/components/BusinessForm'));

export default function AdminDraftBusinesses({ draftBusinesses, onDelete, onSendMessage, onRefresh }) {
    const [sendingId, setSendingId] = useState(null);
    const [sentIds, setSentIds] = useState({});
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [approvingId, setApprovingId] = useState(null);

    const handleApproveBusiness = async (b) => {
        setApprovingId(b.id);
        try {
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = today.substring(0, 7);
            const virtualRecipients = Array.from({ length: 21 }, (_, i) => ({
                email: `free-virtual-${Date.now()}-${i}@system`,
                sent_date: today,
                month: currentMonth,
                type: 'gift'
            }));
            await base44.entities.Business.update(b.id, {
                is_active: true,
                is_draft: false,
                payment_plan: 'community',
                current_month_start_date: today,
                current_month_recipients_count: 21,
                total_recipients_sent: (b.total_recipients_sent || 0) + 21,
                recipients_history: [...(b.recipients_history || []), ...virtualRecipients],
                pending_recipients_to_send: []
            });

            // שליחת מייל אישור לבעל העסק — זהה לעסק חדש שאושר דרך "עסקים ממתינים"
            const ownerEmail = getBusinessOwnerEmail(b);
            if (ownerEmail) {
                try {
                    const approvalHtml = `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #10b981;">מזל טוב! העסק שלך אושר!</h2>
                        <p>יש לנו חדשות מעולות! העסק שלך <strong>"${b.name}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
                        <div style="background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border: 2px solid #14b8a6; border-radius: 12px; padding: 22px; margin: 24px 0;">
                            <h3 style="color: #0f766e; margin-top: 0; font-size: 18px;">🎨 עריכת דף נחיתה לעסק שלך</h3>
                            <p style="color: #334155; margin: 8px 0 0;">כעת תוכל לערוך את דף העסק כ<strong>דף נחיתה מעוצב</strong> — בחר מ<strong>תבניות מוכנות</strong> או בנה מהתחלה. ניתן גם להשתמש בו כ<strong>דף נחיתה עצמאי</strong>, ללא קשר לאתר. כנס ללוח הבקרה ← "ניהול דפי נחיתה".</p>
                        </div>
                        <div style="background-color: #f8fafc; border: 2px solid #0d9488; border-radius: 12px; padding: 22px; margin: 24px 0;">
                            <h3 style="color: #0f766e; margin-top: 0; font-size: 18px;">🚀 מה הלאה?</h3>
                            <p style="color: #334155; margin: 8px 0 14px;">מעכשיו לוח הבקרה האישי שלך הוא מרכז הפעילות — נכנסים אליו בלחיצה אחת ומקבלים שליטה מלאה על העסק:</p>
                            <ul style="list-style: none; padding: 0; margin: 0; color: #1e293b; line-height: 1.9;">
                                <li style="margin-bottom: 10px;">✅ <strong>עריכה ועדכון מלאים</strong> של פרטי העסק, התמונות, הקטלוגים, מיקום העסק ודרכי יצירת הקשר — בכל זמן ובאופן עצמאי.</li>
                                <li style="margin-bottom: 10px;">✅ <strong>הארכה ועדכון של תקופת הפרסום</strong> באתר — מעבר לתקופה שכבר קיבלת, כדי להישאר חשופים לקהל שלך לאורך זמן.</li>
                                <li>✅ <strong>חידוש משמעותי:</strong> שליחת <strong>מיילים פרסומיים מעוצבים</strong> על העסק שלך, וכן <strong>מיילים מעוצבים לבקשת המלצות</strong> מלקוחות מרוצים — ישירות מתוך האתר.</li>
                            </ul>
                        </div>
                        <div style="text-align: center; margin: 30px 0;"><a href="${window.location.origin}/Dashboard" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">כנס ללוח הבקרה שלך</a></div>
                        <p>תודה שהצטרפת לקהילת "פרסום המונים"!<br>צוות פרסום המונים</p>
                    </div>`;
                    await sendEmailViaResend({
                        to: ownerEmail,
                        subject: `🎉 העסק "${b.name}" אושר ועלה לפרסום!`,
                        html: approvalHtml,
                        from_name: 'צוות פרסום המונים',
                        reply_to: 'info@pirsum-hamonim.com',
                        defer_if_restricted: true
                    });

                    await base44.entities.AdminEmail.create({
                        business_id: b.id,
                        business_name: b.name,
                        to_email: ownerEmail,
                        subject: `🎉 העסק "${b.name}" אושר ועלה לפרסום!`,
                        email_type: 'approval',
                        html_body: approvalHtml,
                        from_name: 'צוות פרסום המונים',
                        reply_to: 'info@pirsum-hamonim.com',
                        sent_at: new Date().toISOString(),
                    }).catch(() => {});
                } catch (emailErr) {
                    console.error('Failed to send approval email:', emailErr);
                }
            }

            if (onRefresh) onRefresh();
            alert('✅ העסק אושר ועלה לפרסום! נשלח מייל אישור לבעל העסק.');
        } catch (e) {
            console.error(e);
            alert('❌ שגיאה באישור העסק.');
        } finally {
            setApprovingId(null);
        }
    };

    const handleSendHelpEmail = async (b) => {
        const ownerEmail = b.owner_email || b.created_by;
        if (!ownerEmail) { alert('לא נמצאה כתובת מייל לבעל העסק.'); return; }

        setSendingId(b.id);
        try {
            const subject = `מדוע לא סיימתם את הרישום?`;
            const html = `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.8; max-width: 600px; margin: 0 auto; color: #1e293b;">
                <h2 style="color: #0d9488; border-bottom: 2px solid #ccfbf1; padding-bottom: 10px;">שלום,</h2>
                <p style="font-size: 16px;">ראינו שהתחלתם את תהליך הרישום של העסק <strong>"${b.name}"</strong> אצלנו ב"פרסום המונים" — ושמחנו!</p>
                <p style="font-size: 16px;">אבל שמנו לב שהתהליך עצר באמצע, ורצינו לדעת — האם נתקלתם במשהו שלא היה ברור? משהו שעצר אתכם?</p>
                <div style="background: #f0fdfa; border-right: 4px solid #0d9488; border-radius: 8px; padding: 20px; margin: 24px 0;">
                    <p style="margin: 0; font-size: 15px; color: #115e59; font-weight: 600;">
                        אנחנו כאן בשבילכם — ונשמח לעזור לכם להתקדם ולפרסם את העסק שלכם.
                    </p>
                    <p style="margin: 10px 0 0 0; font-size: 15px; color: #115e59;">
                        פשוט ענו על מייל זה ונסייע לכם בכל שאלה.
                    </p>
                </div>
                <div style="text-align: center; margin: 28px 0;">
                    <a href="${window.location.origin}/Dashboard" style="display: inline-block; background: #0d9488; color: white; padding: 14px 32px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 17px; box-shadow: 0 4px 12px rgba(13,148,136,0.25);">
                        להמשך הרישום ›
                    </a>
                </div>
                <p style="margin-top: 28px; color: #475569; font-size: 15px;">
                    תודה,<br>
                    <strong style="color: #0d9488;">צוות פרסום המונים</strong>
                </p>
            </div>`;

            const result = await sendEmailViaResend({
                to: ownerEmail,
                subject,
                html,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com'
            });
            if (!result?.data?.success) {
                throw new Error(`שגיאה: ${result?.data?.error || result?.data?.status || 'unknown'} | מייל יעד: ${ownerEmail}`);
            }

            const sentAt = new Date().toISOString();

            // עדכן את העסק עם תאריך השליחה
            await base44.entities.Business.update(b.id, {
                last_inquiry_sent_date: sentAt,
            }).catch(() => {});

            // שמור רשומת AdminEmail
            await base44.entities.AdminEmail.create({
                business_id: b.id,
                business_name: b.name,
                to_email: ownerEmail,
                subject,
                email_type: 'inquiry',
                html_body: html,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com',
                sent_at: sentAt,
            }).catch(() => {});

            setSentIds(prev => ({ ...prev, [b.id]: sentAt }));
            if (onRefresh) onRefresh();
            alert('✅ המייל נשלח בהצלחה!');
        } catch (e) {
            console.error(e);
            alert('❌ שגיאה בשליחת המייל.');
        } finally {
            setSendingId(null);
        }
    };

    if (!draftBusinesses || draftBusinesses.length === 0) {
        return (
            <div id="draft-businesses">
                <Card className="border-0 shadow-sm bg-white overflow-hidden rounded-3xl" style={{ borderRight: '4px solid #f59e0b' }}>
                    <CardHeader className="border-b border-amber-100 pb-4 bg-amber-50/60">
                        <CardTitle className="flex items-center gap-3 text-amber-900 text-xl font-bold">
                            <div className="w-1 h-8 bg-amber-400 rounded-full"></div>
                            🖊️ טיוטות פעילות
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="py-8 text-center text-slate-400 text-sm">
                        אין טיוטות פעילות כרגע
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div id="draft-businesses">
            <Card className="border-0 shadow-sm bg-white overflow-hidden rounded-3xl" style={{ borderRight: '4px solid #f59e0b' }}>
                <CardHeader className="border-b border-amber-100 pb-4 bg-amber-50/60">
                    <CardTitle className="flex items-center gap-3 text-amber-900 text-xl font-bold">
                        <div className="w-1 h-8 bg-amber-400 rounded-full"></div>
                        🖊️ טיוטות פעילות — בעלי עסקים שפתחו טופס אך לא לחצו שמור
                        <span className="bg-amber-500 text-white text-sm px-3 py-1 rounded-full font-bold">{draftBusinesses.length}</span>
                    </CardTitle>
                    <p className="text-amber-700 text-sm mt-1">
                        אלו משתמשים שהתחילו למלא את הטופס אך עדיין לא השלימו. שקול לפנות אליהם ולהציע עזרה.
                    </p>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="divide-y divide-amber-100">
                        {draftBusinesses.map(b => (
                            <div key={b.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-amber-50/40 transition-colors">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="font-bold text-slate-800 text-base">{b.name}</h3>
                                        <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full border border-amber-200">
                                            טיוטה — טרם נשמר
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-500 mt-1">
                                        <span className="font-medium">מייל:</span> {b.owner_email || b.created_by || 'לא ידוע'}
                                    </p>
                                    {b.draft_started_at && (() => {
                                        const diffMs = Date.now() - new Date(b.draft_started_at).getTime();
                                        const minutes = Math.floor(diffMs / 60000);
                                        const hours = Math.floor(minutes / 60);
                                        const days = Math.floor(hours / 24);
                                        const months = Math.floor(days / 30);
                                        let elapsedText;
                                        if (months >= 1) {
                                            const remDays = days % 30;
                                            elapsedText = months + (months === 1 ? ' חודש' : ' חודשים') + (remDays > 0 ? ` ו-${remDays} ${remDays === 1 ? 'יום' : 'ימים'}` : '');
                                        } else if (days >= 1) {
                                            const remHours = hours % 24;
                                            elapsedText = days + (days === 1 ? ' יום' : ' ימים') + (remHours > 0 ? ` ו-${remHours} שעות` : '');
                                        } else if (hours >= 1) {
                                            const remMin = minutes % 60;
                                            elapsedText = hours + (hours === 1 ? ' שעה' : ' שעות') + (remMin > 0 ? ` ו-${remMin} דקות` : '');
                                        } else {
                                            elapsedText = minutes + ' דקות';
                                        }
                                        return (
                                            <p className="text-xs text-amber-600 mt-1">
                                                ⏱️ נפתח: {new Date(b.draft_started_at).toLocaleString('he-IL')}
                                                {' '}({elapsedText} לפני כן)
                                            </p>
                                        );
                                    })()}
                                    {(sentIds[b.id] || b.last_inquiry_sent_date) && (
                                        <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3" />
                                            נשלח הודעה: {new Date(sentIds[b.id] || b.last_inquiry_sent_date).toLocaleString('he-IL')}
                                        </p>
                                    )}
                                </div>
                                <div className="flex gap-2 flex-shrink-0">
                                    <Button size="sm" variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-50"
                                       onClick={() => setEditingBusiness(b)}>
                                       <Eye className="w-4 h-4 ml-1" /> צפה/ערוך
                                    </Button>
                                    <Button size="sm" variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50"
                                       onClick={() => handleSendHelpEmail(b)}
                                       disabled={sendingId === b.id}>
                                       {sendingId === b.id
                                           ? <><Loader2 className="w-4 h-4 ml-1 animate-spin" /> שולח...</>
                                           : <><Mail className="w-4 h-4 ml-1" /> שלח עזרה</>
                                       }
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button size="sm" className="bg-teal-600 hover:bg-teal-700 text-white" disabled={approvingId === b.id}>
                                                {approvingId === b.id
                                                    ? <><Loader2 className="w-4 h-4 ml-1 animate-spin" /> מאשר...</>
                                                    : <><Check className="w-4 h-4 ml-1" /> אשר פרסום</>
                                                }
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent dir="rtl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>אישור עסק לפרסום</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם לאשר את "{b.name}" לפרסום באתר? פעולה זו תקנה לעסק 3 חודשים חינם (מסלול קהילתי) גם אם בעל העסק לא סיים את הרישום.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleApproveBusiness(b)} className="bg-teal-600 hover:bg-teal-700">
                                                    אשר ופרסם
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button size="sm" variant="outline" className="border-red-200 text-red-600 hover:bg-red-50">
                                                <Trash2 className="w-4 h-4 ml-1" /> מחק
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent dir="rtl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>מחיקת טיוטה</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם למחוק את הטיוטה של "{b.name}"? הפעולה אינה הפיכה.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onDelete(b.id)} className="bg-red-600 hover:bg-red-700">
                                                    מחק
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={!!editingBusiness} onOpenChange={(open) => !open && setEditingBusiness(null)}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto text-right" dir="rtl">
                    <DialogHeader>
                        <DialogTitle>צפייה/עריכת טיוטה: {editingBusiness?.name}</DialogTitle>
                    </DialogHeader>
                    {editingBusiness && (
                        <div className="mt-4">
                            <Suspense fallback={<div className="h-60 flex items-center justify-center"><Loader2 className="animate-spin text-teal-600" /></div>}>
                                <BusinessForm
                                    business={editingBusiness}
                                    onSave={(savedBusiness) => {
                                        if (onRefresh) onRefresh();
                                        setEditingBusiness(null);
                                    }}
                                />
                            </Suspense>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}