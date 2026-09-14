import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mail, MessageCircle, Megaphone, Star, Copy, Check, ArrowRight, Link2 } from 'lucide-react';
import { createLandingPageFullUrl } from '@/lib/landingPageSlug';

/**
 * חלון בחירת אמצעי שליחה (מייל / WhatsApp).
 * בחירת יעד הקישור (דף העסק או אחד מדפי הנחיתה) מוצגת רק בשלב השני —
 * בשלב 'שליחה למייל' או בשלב ה-WhatsApp — ולא במסך בחירת אמצעי השליחה.
 * onChooseEmail(target) — target: { type: 'business' } | { type: 'landing', id, name }
 */
export default function SendMethodDialog({ open, onOpenChange, business, landingPages = [], onChooseEmail }) {
    const [step, setStep] = useState('method'); // 'method' | 'email' | 'whatsapp'
    const [copied, setCopied] = useState(null);
    const [linkTarget, setLinkTarget] = useState({ type: 'business' });
    const [targetTouched, setTargetTouched] = useState(false);

    // הרשימה מוצגת רק כשיש דפי נחיתה — דף נחיתה יחיד שכבר מוגדר כדף העסק (פעיל יחיד) לא נחשב בחירה
    const showTargetSelect = landingPages.length > 0 && !(landingPages.length === 1 && landingPages[0].is_active);

    // ברירת מחדל בכל פתיחה: דף הנחיתה הפעיל, אחרת דף העסק.
    // בחירה ידנית של המשתמש לא נדרסת גם אם הרשימה מתרעננת בזמן שהחלון פתוח.
    useEffect(() => {
        if (!open) {
            setTargetTouched(false);
            setStep('method');
            return;
        }
        if (targetTouched) return;
        const activePage = landingPages.find(p => p.is_active);
        setLinkTarget(activePage ? { type: 'landing', id: activePage.id, name: activePage.name } : { type: 'business' });
    }, [open, landingPages, targetTouched]);

    // אם נבחר דף נחיתה — הקישור יפנה אליו. אחרת — קישור המעקב הרגיל לדף העסק.
    const businessUrl = linkTarget?.type === 'landing'
        ? createLandingPageFullUrl(business, linkTarget.name, linkTarget.id)
        : (business ? `${window.location.origin}/wa/${business.id.slice(0, 8)}` : '');

    const handleTargetValueChange = (value) => {
        setTargetTouched(true);
        if (value === 'business') {
            setLinkTarget({ type: 'business' });
            return;
        }
        const page = landingPages.find(p => p.id === value);
        if (page) setLinkTarget({ type: 'landing', id: page.id, name: page.name });
    };

    const targetSelect = (
        <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Link2 className="w-4 h-4 text-slate-400" />
                לאיזה עמוד יפנה הקישור?
            </div>
            <Select value={linkTarget?.type === 'landing' ? linkTarget.id : 'business'} onValueChange={handleTargetValueChange}>
                <SelectTrigger className="w-full h-12 text-right border-2 border-slate-200 shadow-sm">
                    <SelectValue placeholder="בחר עמוד יעד" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                    <SelectItem value="business">דף העסק</SelectItem>
                    {landingPages.map((page) => (
                        <SelectItem key={page.id} value={page.id}>
                            {page.name || 'דף נחיתה'}{page.is_active ? ' (פעיל)' : ''}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );

    const buildWhatsAppMessage = (type) => {
        if (!business) return '';
        const description = business.description || '';
        const link = businessUrl;

        if (type === 'recommendation') {
            return [
                '✨ שלום יקר/ה! ✨',
                '',
                `אני בעל/ת העסק "${business.name}".`,
                'שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!',
                '',
                '💜 נשמח מאוד להמלצה שלך — ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות',
                '',
                `👉 להמלצה לחץ כאן: ${link}`,
                '',
                '💬 יש לך שאלות? תשובה להודעה זו תגיע ישירות אליי.'
            ].join('\n');
        }

        const lines = [
            '✨ המלצה חמה בשבילך ✨',
            '',
            `🌟 ${business.name} — העסק הזה בדיוק בשבילך!`
        ];
        if (description) {
            lines.push('');
            lines.push(description);
        }
        lines.push('');
        lines.push(`📌 לפרטים נוספים וצפייה בעסק לחץ כאן: ${link}`);
        lines.push('');
        lines.push('🌟 "פרסום המונים" — הקהילה של העסקים החרדיים');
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
        if (!open) setStep('method');
        onOpenChange(open);
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md text-right" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="text-center text-xl">
                        {step === 'whatsapp' ? 'שליחה דרך WhatsApp' : step === 'email' ? 'שליחה למייל' : 'בחר אמצעי שליחה'}
                    </DialogTitle>
                    {step === 'method' && (
                        <DialogDescription className="text-center">
                            בחר כיצד תרצה לשלוח את הפרסום או בקשת ההמלצה עבור {business?.name}
                        </DialogDescription>
                    )}
                </DialogHeader>

                {step === 'method' && (
                    <div className="space-y-3 mt-4">
                        <button
                            onClick={() => {
                                if (showTargetSelect) {
                                    setStep('email');
                                } else {
                                    handleClose(false);
                                    onChooseEmail(linkTarget);
                                }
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
                            onClick={() => setStep('whatsapp')}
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
                )}

                {step === 'email' && (
                    <div className="space-y-4 mt-4">
                        {targetSelect}

                        <Button
                            onClick={() => {
                                handleClose(false);
                                onChooseEmail(linkTarget);
                            }}
                            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-base"
                        >
                            המשך
                        </Button>

                        <Button
                            variant="ghost"
                            onClick={() => setStep('method')}
                            className="w-full text-slate-500"
                        >
                            חזרה
                        </Button>
                    </div>
                )}

                {step === 'whatsapp' && (
                    <div className="space-y-4 mt-4">
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 text-right">
                            <p className="font-bold mb-1">📊 חשוב לדעת: ספירת חשיפות</p>
                            <p>המערכת סופרת רק נמענים ייחודיים — כל מכשיר שנכנס לדף העסק דרך הקישור נספר פעם אחת, גם אם אותו אדם ילחץ מספר פעמים. כך תקבל ספירה אמיתית של כמה אנשים שונים נחשפו לעסק שלך.</p>
                        </div>

                        {showTargetSelect && targetSelect}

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
                            onClick={() => setStep('method')}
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