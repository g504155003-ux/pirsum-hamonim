import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Mail, MessageCircle, Megaphone, Star, Copy, Check, ArrowRight } from 'lucide-react';
import { createBusinessUrl } from '@/components/business/businessSlug';

export default function SendMethodDialog({ open, onOpenChange, business, onChooseEmail }) {
    const [whatsappStep, setWhatsappStep] = useState(false);
    const [copied, setCopied] = useState(null);

    const businessUrl = business
        ? `${window.location.origin}${createBusinessUrl(business.id, business.name)}`
        : '';

    const buildWhatsAppMessage = (type) => {
        if (!business) return '';
        const description = business.description || '';
        const locations = business.locations && business.locations.length > 0
            ? business.locations.join(', ')
            : '';

        if (type === 'recommendation') {
            return [
                'שלום יקר/ה!',
                '',
                `אני בעל/ת העסק "${business.name}".`,
                'שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!',
                '',
                '💜 נשמח מאוד להמלצה שלך',
                'ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות',
                '',
                '👉 לחץ כאן להמליץ:',
                businessUrl,
                '',
                '💬 יש לך שאלות? תשובה להודעה זו תגיע ישירות אליי.'
            ].join('\n');
        }

        // promotion
        const lines = [
            'המלצה חמה בשבילך ✨',
            '',
            `${business.name} חושב/ת שהעסק הזה בדיוק בשבילך:`
        ];
        if (description) {
            lines.push('');
            lines.push(description);
        }
        if (locations) {
            lines.push('');
            lines.push(`📍 ${locations}`);
        }
        lines.push('');
        lines.push('לפרטים נוספים וצפייה בעסק:');
        lines.push(businessUrl);
        lines.push('');
        lines.push('"פרסום המונים" - הקהילה של העסקים החרדיים');
        return lines.join('\n');
    };

    const openWhatsApp = (type) => {
        const message = buildWhatsAppMessage(type);
        const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    };

    const handleCopy = (type) => {
        const message = buildWhatsAppMessage(type);
        navigator.clipboard.writeText(message).then(() => {
            setCopied(type);
            setTimeout(() => setCopied(null), 2000);
        });
    };

    const handleClose = (open) => {
        if (!open) setWhatsappStep(false);
        onOpenChange(open);
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md text-right" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="text-center text-xl">
                        {whatsappStep ? 'שליחה דרך WhatsApp' : 'בחר אמצעי שליחה'}
                    </DialogTitle>
                    {!whatsappStep && (
                        <DialogDescription className="text-center">
                            בחר כיצד תרצה לשלוח את הפרסום או בקשת ההמלצה עבור {business?.name}
                        </DialogDescription>
                    )}
                </DialogHeader>

                {!whatsappStep ? (
                    <div className="space-y-3 mt-4">
                        <button
                            onClick={() => {
                                handleClose(false);
                                onChooseEmail();
                            }}
                            className="w-full p-5 rounded-2xl border-2 border-transparent bg-white hover:border-blue-300 hover:bg-blue-50/50 shadow-sm transition-all flex items-center gap-4 text-right"
                        >
                            <div className="bg-blue-100 p-3 rounded-xl flex-shrink-0">
                                <Mail className="w-7 h-7 text-blue-600" />
                            </div>
                            <div className="flex-1">
                                <div className="font-bold text-slate-900 text-lg">שליחה למייל</div>
                                <div className="text-sm text-slate-500">הזן כתובות מייל והמערכת תשלח עבורך</div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-slate-300 flex-shrink-0" />
                        </button>

                        <button
                            onClick={() => setWhatsappStep(true)}
                            className="w-full p-5 rounded-2xl border-2 border-transparent bg-white hover:border-green-400 hover:bg-green-50/50 shadow-sm transition-all flex items-center gap-4 text-right"
                        >
                            <div className="bg-green-100 p-3 rounded-xl flex-shrink-0">
                                <MessageCircle className="w-7 h-7 text-green-600" />
                            </div>
                            <div className="flex-1">
                                <div className="font-bold text-slate-900 text-lg">שליחה דרך WhatsApp</div>
                                <div className="text-sm text-slate-500">פתח את WhatsApp עם הודעה מוכנה</div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-slate-300 flex-shrink-0" />
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4 mt-4">
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 text-right">
                            <p className="font-bold mb-1">📊 איך נספרים הנמענים?</p>
                            <p>המערכת סופרת לפי נמענים ייחודיים בלבד — כל מכשיר שלוחץ על הקישור לדף העסק נספר פעם אחת, גם אם אותו אדם ילחץ מספר פעמים. בכך מתקבלת ספירה אמיתית של כמה אנשים שונים נחשפו לעסק שלך דרך השיתוף.</p>
                        </div>

                        <div className="border-2 border-slate-100 rounded-2xl p-4 hover:border-teal-300 transition-colors">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="bg-teal-100 p-2 rounded-lg">
                                    <Megaphone className="w-5 h-5 text-teal-600" />
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-slate-900">שליחת פרסום</div>
                                    <div className="text-xs text-slate-500">הצג את העסק לאנשי קשר</div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={() => openWhatsApp('promotion')}
                                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                >
                                    <MessageCircle className="w-4 h-4 ml-2" />
                                    פתח WhatsApp
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => handleCopy('promotion')}
                                    title="העתק הודעה"
                                >
                                    {copied === 'promotion'
                                        ? <Check className="w-4 h-4 text-green-600" />
                                        : <Copy className="w-4 h-4" />}
                                </Button>
                            </div>
                        </div>

                        <div className="border-2 border-slate-100 rounded-2xl p-4 hover:border-yellow-300 transition-colors">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="bg-yellow-100 p-2 rounded-lg">
                                    <Star className="w-5 h-5 text-yellow-600" />
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-slate-900">בקשת המלצה</div>
                                    <div className="text-xs text-slate-500">בקש המלצה מלקוחות</div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={() => openWhatsApp('recommendation')}
                                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                >
                                    <MessageCircle className="w-4 h-4 ml-2" />
                                    פתח WhatsApp
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => handleCopy('recommendation')}
                                    title="העתק הודעה"
                                >
                                    {copied === 'recommendation'
                                        ? <Check className="w-4 h-4 text-green-600" />
                                        : <Copy className="w-4 h-4" />}
                                </Button>
                            </div>
                        </div>

                        <Button
                            variant="ghost"
                            onClick={() => setWhatsappStep(false)}
                            className="w-full text-slate-500"
                        >
                            חזרה
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}