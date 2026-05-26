import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Trash2, AlertCircle, Mail } from 'lucide-react';
import BusinessForm from './BusinessForm';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { createPageUrl } from '@/utils';

export default function AdminAddBusinessForm({ onSave, onCancel, freeWithoutEmailsEnabled = false }) {
    const [businessOwnerEmail, setBusinessOwnerEmail] = useState('');
    const [initialRecipients, setInitialRecipients] = useState([{ email: '' }]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleRecipientChange = (index, value) => {
        const newRecipients = [...initialRecipients];
        newRecipients[index].email = value;
        setInitialRecipients(newRecipients);
    };

    const addRecipientField = () => {
        setInitialRecipients([...initialRecipients, { email: '' }]);
    };

    const removeRecipientField = (index) => {
        if (initialRecipients.length === 1) return;
        const newRecipients = [...initialRecipients];
        newRecipients.splice(index, 1);
        setInitialRecipients(newRecipients);
    };

    // נקרא מתוך BusinessForm כאשר המשתמש לוחץ "שמור"
    // BusinessForm מעביר אלינו את כל פרטי העסק שכבר עברו עיבוד (formattedAddresses וכו')
    const handleBusinessFormSave = async (businessData) => {
        setError('');

        // ולידציה של מייל בעל העסק (ייחודי למנהל)
        if (!businessOwnerEmail || businessOwnerEmail.trim() === '') {
            setError('שדה "מייל בעל העסק" הוא שדה חובה');
            // גלילה לראש הדיאלוג
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setIsLoading(true);

        try {
            const validRecipients = initialRecipients
                .map(r => r.email.trim())
                .filter(email => email !== '');

            // מצב "פרסום חינמי ללא שליחת מיילים" — יוצרים את העסק עם 21 נמענים וירטואליים (3 חודשי חסד)
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = today.substring(0, 7);
            const virtualRecipients = freeWithoutEmailsEnabled
                ? Array.from({ length: 21 }, (_, i) => ({
                    email: `free-virtual-${Date.now()}-${i}@system`,
                    sent_date: today,
                    month: currentMonth,
                    type: 'promotion'
                }))
                : [];

            const newBusinessData = {
                ...businessData,
                owner_email: businessOwnerEmail.trim(),
                is_active: false,
                current_month_recipients_count: freeWithoutEmailsEnabled ? 21 : 0,
                total_recipients_sent: freeWithoutEmailsEnabled ? 21 : 0,
                recipients_history: virtualRecipients,
                pending_recipients_to_send: freeWithoutEmailsEnabled ? [] : validRecipients,
                has_pending_changes: false,
                pending_changes: null
            };

            const newBusiness = await base44.entities.Business.create(newBusinessData);

            // שליחת מייל לבעל העסק
            await sendEmailViaResend({
                to: newBusiness.owner_email,
                subject: `🎉 העסק שלך "${newBusiness.name}" נוצר בהצלחה בפרסום המונים!`,
                html: `
                    <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #0f172a;">העסק שלך נוצר!</h2>
                        <p>שלום,</p>
                        <p>ברכות! צוות "פרסום המונים" יצר עבורך את העסק <strong>"${newBusiness.name}"</strong> באתר.</p>
                        <div style="background-color: #f1f5f9; border: 2px solid #0f172a; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <h3 style="color: #0f172a; margin-top: 0;">📋 העסק ממתין לאישור</h3>
                            <p style="color: #334155;">העסק שלך נוצר ונמצא בתהליך אישור. לאחר שהמנהל יאשר אותו, הוא יעלה לאתר ויהיה גלוי לכל המבקרים.</p>
                        </div>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">
                                כנס ללוח הבקרה שלך
                            </a>
                        </div>
                        <p>ברוכים הבאים לקהילת "פרסום המונים"!</p>
                        <p>בהצלחה,<br>צוות פרסום המונים</p>
                    </div>
                `,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com'
            });

            // שליחת מייל למנהל
            await sendEmailViaResend({
                to: 'g504155003@gmail.com',
                subject: `✅ עסק חדש נוצר על ידי מנהל: ${newBusiness.name}`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #10b981;">עסק חדש נוצר על ידי מנהל</h2>
                        <p>עסק חדש בשם <strong>"${newBusiness.name}"</strong> נוצר עבור המשתמש <strong>${newBusiness.owner_email}</strong>.</p>
                        ${!freeWithoutEmailsEnabled ? `<p><strong>נמענים ראשוניים:</strong> ${validRecipients.length > 0 ? validRecipients.length : 'אין'}</p>` : ''}
                        <p>העסק ממתין לאישור סופי שלך כדי לעלות לאתר.</p>
                    </div>
                `,
                from_name: 'מערכת פרסום המונים - התראה אוטומטית'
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

            {/* טופס העסק המלא - זהה לחלוטין לטופס של בעל העסק */}
            <BusinessForm
                onSave={handleBusinessFormSave}
                onCancel={onCancel}
                submitButtonText={isLoading ? 'יוצר עסק...' : 'צור עסק'}
                isAdmin={true}
            />

            {/* נמענים ראשוניים - מוסתר במצב "פרסום חינמי ללא שליחת מיילים" */}
            {!freeWithoutEmailsEnabled && (
                <Card className="border-2 border-green-300 bg-green-50">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Mail className="w-5 h-5 text-green-600" />
                            <CardTitle>נמענים ראשוניים (אופציונלי)</CardTitle>
                        </div>
                        <CardDescription>
                            הזן כתובות מייל של נמענים לשליחת מייל פרסומי. המיילים יישלחו רק לאחר שתאשר את העסק.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {initialRecipients.map((recipient, index) => (
                            <div key={index} className="flex gap-2 items-center">
                                <Input
                                    type="email"
                                    placeholder="כתובת מייל של נמען"
                                    value={recipient.email}
                                    onChange={(e) => handleRecipientChange(index, e.target.value)}
                                    className="flex-1"
                                    style={{ direction: 'ltr', textAlign: 'left' }}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeRecipientField(index)}
                                    disabled={initialRecipients.length === 1}
                                    className="text-red-500 hover:text-red-700"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={addRecipientField}
                            className="w-full"
                        >
                            <Plus className="h-4 w-4 ml-2" />
                            הוסף נמען
                        </Button>
                        <p className="text-xs text-green-700">
                            💡 נמענים אלו יוסיפו נקודות זיכוי לבעל העסק ויעזרו לו להגיע להפעלה מהירה יותר
                        </p>
                    </CardContent>
                </Card>
            )}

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