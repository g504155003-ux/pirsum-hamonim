import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, AlertCircle, Mail } from 'lucide-react';
import BusinessForm from './BusinessForm';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { createPageUrl } from '@/utils';

export default function AdminAddBusinessForm({ onSave, onCancel }) {
    const [businessOwnerEmail, setBusinessOwnerEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [formKey, setFormKey] = useState(0);

    const handleClearForm = () => {
        localStorage.removeItem('businessFormDraft');
        setBusinessOwnerEmail('');
        setError('');
        setFormKey(prev => prev + 1);
    };

    // נקרא מתוך BusinessForm כאשר המנהל לוחץ "צור עסק"
    const handleBusinessFormSave = async (businessData) => {
        setError('');

        // ולידציה של מייל בעל העסק (ייחודי למנהל)
        if (!businessOwnerEmail || businessOwnerEmail.trim() === '') {
            setError('שדה "מייל בעל העסק" הוא שדה חובה');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setIsLoading(true);

        try {
            // עסק שנוצר על ידי מנהל = מאושר ופעיל מיד + 3 חודשי פרסום חינם
            // (21 רשומות וירטואליות ב-recipients_history = 3 חודשים, זהה ללוגיקה של freeWithoutEmailsEnabled)
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = today.substring(0, 7);
            const virtualRecipients = Array.from({ length: 21 }, (_, i) => ({
                email: `admin-created-${Date.now()}-${i}@system`,
                sent_date: today,
                month: currentMonth,
                type: 'promotion'
            }));

            const newBusinessData = {
                ...businessData,
                owner_email: businessOwnerEmail.trim().toLowerCase(),
                is_active: true,
                current_month_start_date: today,
                current_month_recipients_count: 21,
                total_recipients_sent: 21,
                recipients_history: virtualRecipients,
                pending_recipients_to_send: [],
                has_pending_changes: false,
                pending_changes: null
            };

            const newBusiness = await base44.entities.Business.create(newBusinessData);

            // שליחת מייל לבעל העסק - זהה למייל שנשלח כשהמנהל לוחץ "אשר" בעסקים ממתינים
            await sendEmailViaResend({
                to: newBusiness.owner_email,
                subject: `🎉 העסק "${newBusiness.name}" אושר ועלה לפרסום!`,
                html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                    <h2 style="color: #10b981;">מזל טוב! העסק שלך אושר!</h2>
                    <p>יש לנו חדשות מעולות! העסק שלך <strong>"${newBusiness.name}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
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
                    <div style="text-align: center; margin: 30px 0;"><a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">כנס ללוח הבקרה שלך</a></div>
                    <p>תודה שהצטרפת לקהילת "פרסום המונים"!<br>צוות פרסום המונים</p>
                </div>`,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com',
                defer_if_restricted: true
            });

            onSave(newBusiness);
        } catch (err) {
            setError('שגיאה ביצירת העסק. אנא וודא שהמייל של בעל העסק תקין ונסה שוב.');
            console.error("Failed to create business:", err);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div dir="rtl" className="space-y-6">
            {/* שדה מייל בעל העסק - ייחודי למנהל */}
            <Card className="border-2 border-slate-200 bg-slate-50 rounded-2xl">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                            <Mail className="w-5 h-5 text-slate-700" />
                        </div>
                        <CardTitle className="text-slate-900">מייל בעל העסק</CardTitle>
                    </div>
                    <CardDescription>הזן את כתובת המייל של בעל העסק - הוא יוכל לנהל את העסק דרך חשבונו</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <Label htmlFor="business_owner_email">כתובת מייל <span className="text-red-500">*</span></Label>
                        <Input
                            id="business_owner_email"
                            type="email"
                            value={businessOwnerEmail}
                            onChange={e => { setBusinessOwnerEmail(e.target.value); setError(''); }}
                            placeholder="example@example.com"
                            style={{ direction: 'ltr', textAlign: 'left' }}
                            className="text-lg"
                        />
                        <p className="text-xs text-gray-600">
                            💡 העסק יקושר לחשבון המשתמש עם המייל הזה. בעל העסק יוכל לנהל אותו דרך לוח הבקרה שלו.
                        </p>
                        <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2 mt-2">
                            ✅ העסק ייווצר <strong>מאושר ופעיל מיד</strong>, ויקבל אוטומטית <strong>3 חודשי פרסום חינם</strong>.
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* הודעת שגיאה כללית של הטופס */}
            {error && (
                <div className="bg-red-100 border-2 border-red-400 rounded-xl p-5 shadow-lg">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-7 h-7 text-red-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="font-bold text-red-900 text-lg mb-1">⚠️ שגיאה</p>
                            <p className="text-red-800 text-base">{error}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* כפתור ניקוי טופס */}
            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={handleClearForm}
                    className="text-sm text-slate-500 hover:text-red-600 underline underline-offset-2 transition-colors"
                >
                    🗑️ נקה את כל הטופס
                </button>
            </div>

            {/* טופס העסק המלא - זהה לחלוטין לטופס של בעל העסק */}
            <BusinessForm
                key={formKey}
                onSave={handleBusinessFormSave}
                onCancel={onCancel}
                submitButtonText={isLoading ? 'יוצר עסק...' : 'צור עסק'}
                isAdmin={true}
            />

            {/* אינדיקטור טעינה גלובלי */}
            {isLoading && (
                <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
                    <div className="bg-white rounded-2xl p-6 shadow-xl flex items-center gap-3">
                        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
                        <span className="font-bold text-slate-900">יוצר עסק...</span>
                    </div>
                </div>
            )}
        </div>
    );
}