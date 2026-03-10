import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle, Star, Building2, Users, TrendingUp, ChevronLeft, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

const BENEFITS = [
    { icon: '🎯', title: 'חשיפה ממוקדת', text: 'הגע לקהל החרדי שמחפש בדיוק את השירות שלך' },
    { icon: '📧', title: 'פרסום ישיר במייל', text: 'הגענו לאלפי נמענים חרדיים בכל חודש' },
    { icon: '⭐', title: 'המלצות אמיתיות', text: 'לקוחות מרוצים ממליצים עליך בפלטפורמה' },
    { icon: '📊', title: 'לוח בקרה מלא', text: 'נהל את הפרסום, עקוב אחרי צפיות והמלצות' },
    { icon: '💰', title: 'מחיר משתלם', text: 'רק 19 ₪ לחודש - פחות מכוס קפה ביום' },
    { icon: '🚀', title: 'הקמה מהירה', text: 'בתוך דקות העסק שלך מפורסם ומוצג' },
];

export default function JoinUs() {
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get('category') || '';
    const cityParam = urlParams.get('city') || '';

    const [stats, setStats] = useState({ businesses: 0, categories: 0 });
    const [formData, setFormData] = useState({ name: '', phone: '', email: '', business_name: '', category: categoryParam, city: cityParam });
    const [submitted, setSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        // SEO
        const title = categoryParam && cityParam
            ? `הצטרף אלינו - ${categoryParam} ב${cityParam} | פרסום המונים`
            : 'הצטרף אלינו | פרסום המונים - פרסם את העסק שלך';
        document.title = title;
        const desc = categoryParam
            ? `פרסם את העסק שלך בתחום ${categoryParam}${cityParam ? ` ב${cityParam}` : ''} ב-19 ₪ לחודש בלבד. 200 הראשונים - 2 חודשים חינם!`
            : 'פרסם את העסק שלך בפלטפורמה המובילה לקהילה החרדית. 200 הראשונים מקבלים 2 חודשים חינם!';
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
        meta.content = desc;

        // Load stats
        base44.entities.Business.filter({ is_active: true })
            .then(businesses => setStats({ businesses: businesses.length, categories: new Set(businesses.flatMap(b => b.categories || [])).size }))
            .catch(() => {});

        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.phone) return;
        setIsSubmitting(true);
        try {
            await base44.integrations.Core.SendEmail({
                to: 'g504155003@gmail.com',
                subject: `בקשה חדשה להצטרפות - ${formData.business_name || formData.name}`,
                body: `<div dir="rtl">
                    <h2>בקשה חדשה להצטרפות לפרסום המונים</h2>
                    <p><strong>שם:</strong> ${formData.name}</p>
                    <p><strong>טלפון:</strong> ${formData.phone}</p>
                    <p><strong>מייל:</strong> ${formData.email || 'לא צוין'}</p>
                    <p><strong>שם העסק:</strong> ${formData.business_name || 'לא צוין'}</p>
                    <p><strong>קטגוריה:</strong> ${formData.category || 'לא צוין'}</p>
                    <p><strong>עיר:</strong> ${formData.city || 'לא צוין'}</p>
                </div>`,
                from_name: 'פרסום המונים - הצטרפות'
            });
            setSubmitted(true);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4" dir="rtl">
                <div className="bg-white rounded-3xl shadow-xl p-10 max-w-lg w-full text-center">
                    <div className="w-20 h-20 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-10 h-10 text-teal-600" />
                    </div>
                    <h1 className="text-2xl font-black text-slate-900 mb-3">קיבלנו את הפרטים!</h1>
                    <p className="text-slate-500 mb-8 leading-relaxed">ניצור איתך קשר בהקדם. בינתיים, תוכל להתחיל ולהירשם לאתר ולפרסם את העסק ישירות.</p>
                    <div className="flex flex-col gap-3">
                        <Button onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))} className="bg-teal-600 hover:bg-teal-700 text-white h-12 text-base font-bold">
                            פרסם את העסק עכשיו
                        </Button>
                        <Link to={createPageUrl("Home")}>
                            <Button variant="outline" className="w-full h-12">חזרה לדף הבית</Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50" dir="rtl">
            {/* Hero */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 text-white py-16 md:py-24 relative overflow-hidden">
                <div className="absolute inset-0 opacity-5">
                    <div className="absolute top-10 right-10 w-64 h-64 bg-teal-400 rounded-full blur-3xl" />
                    <div className="absolute bottom-10 left-10 w-96 h-96 bg-amber-400 rounded-full blur-3xl" />
                </div>
                <div className="container mx-auto px-4 max-w-4xl relative z-10 text-center">
                    {(categoryParam || cityParam) && (
                        <div className="flex items-center justify-center gap-2 mb-6">
                            <Link to={createPageUrl("Home")} className="text-slate-400 hover:text-white text-sm transition-colors">דף הבית</Link>
                            <ChevronLeft className="w-4 h-4 text-slate-500" />
                            {categoryParam && cityParam && (
                                <>
                                    <Link to={`${createPageUrl("CategoryCity")}?category=${encodeURIComponent(categoryParam)}&city=${encodeURIComponent(cityParam)}`} className="text-slate-300 hover:text-white text-sm transition-colors">
                                        {categoryParam} ב{cityParam}
                                    </Link>
                                    <ChevronLeft className="w-4 h-4 text-slate-500" />
                                </>
                            )}
                            <span className="text-white text-sm">הצטרף אלינו</span>
                        </div>
                    )}

                    <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 rounded-full px-4 py-2 text-amber-300 text-sm font-bold mb-6">
                        🎁 מבצע השקה: 200 העסקים הראשונים - 2 חודשים חינם!
                    </div>

                    <h1 className="text-4xl md:text-6xl font-black mb-6 leading-tight">
                        {categoryParam && cityParam
                            ? <>פרסם את העסק שלך<br /><span className="text-teal-400">{categoryParam} ב{cityParam}</span></>
                            : <>הצטרף לפלטפורמה<br /><span className="text-teal-400">המובילה לקהילה</span></>
                        }
                    </h1>
                    <p className="text-slate-300 text-lg md:text-xl leading-relaxed max-w-2xl mx-auto mb-8">
                        {stats.businesses > 0
                            ? `הצטרף ל-${stats.businesses}+ עסקים שכבר מפרסמים ומגיעים לאלפי לקוחות חרדיים בכל חודש`
                            : 'הגע לאלפי לקוחות חרדיים שמחפשים בדיוק את השירות שלך'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-4 mb-10">
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle className="w-4 h-4 text-teal-400" /> ללא התחייבות
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle className="w-4 h-4 text-teal-400" /> הקמה תוך דקות
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-300">
                            <CheckCircle className="w-4 h-4 text-teal-400" /> רק 19 ₪ לחודש
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="flex flex-wrap justify-center gap-8">
                        <div className="text-center">
                            <div className="text-3xl font-black text-white">{stats.businesses}+</div>
                            <div className="text-slate-400 text-sm">עסקים פעילים</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-black text-white">{stats.categories}+</div>
                            <div className="text-slate-400 text-sm">קטגוריות</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-black text-white">₪19</div>
                            <div className="text-slate-400 text-sm">לחודש בלבד</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 max-w-5xl py-16 space-y-16">

                {/* Benefits */}
                <section>
                    <h2 className="text-2xl md:text-3xl font-black text-slate-900 text-center mb-10">למה לפרסם אצלנו?</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {BENEFITS.map((b, i) => (
                            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                                <div className="text-3xl mb-3">{b.icon}</div>
                                <h3 className="font-bold text-slate-900 text-base mb-2">{b.title}</h3>
                                <p className="text-slate-500 text-sm leading-relaxed">{b.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Main CTA section */}
                <section className="grid md:grid-cols-2 gap-10 items-start">
                    {/* Form */}
                    <div className="bg-white rounded-3xl p-8 shadow-lg border border-slate-100 order-1">
                        <h2 className="text-xl font-black text-slate-900 mb-2">השאר פרטים ונחזור אליך</h2>
                        <p className="text-slate-500 text-sm mb-6">או <button onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))} className="text-teal-600 font-semibold hover:underline">הירשם עכשיו ופרסם בעצמך</button></p>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Label>שם מלא *</Label>
                                <Input value={formData.name} onChange={e => setFormData(p => ({...p, name: e.target.value}))} placeholder="ישראל ישראלי" required className="mt-1" dir="rtl" />
                            </div>
                            <div>
                                <Label>טלפון *</Label>
                                <Input value={formData.phone} onChange={e => setFormData(p => ({...p, phone: e.target.value}))} placeholder="050-0000000" required className="mt-1" type="tel" />
                            </div>
                            <div>
                                <Label>מייל</Label>
                                <Input value={formData.email} onChange={e => setFormData(p => ({...p, email: e.target.value}))} placeholder="your@email.com" className="mt-1" type="email" />
                            </div>
                            <div>
                                <Label>שם העסק</Label>
                                <Input value={formData.business_name} onChange={e => setFormData(p => ({...p, business_name: e.target.value}))} placeholder="שם העסק שלך" className="mt-1" dir="rtl" />
                            </div>
                            <Button type="submit" className="w-full h-12 bg-teal-600 hover:bg-teal-700 text-white font-bold text-base" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'שלח ואחזור אליך'}
                            </Button>
                        </form>
                        <div className="mt-4 pt-4 border-t border-slate-100 text-center">
                            <p className="text-slate-500 text-sm mb-3">או הצטרף ישירות:</p>
                            <Button onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))} variant="outline" className="w-full h-11 font-bold border-teal-200 text-teal-700 hover:bg-teal-50">
                                הרשמה עצמאית →
                            </Button>
                        </div>
                    </div>

                    {/* Pricing */}
                    <div className="space-y-6 order-2">
                        <div className="bg-gradient-to-br from-teal-600 to-teal-700 rounded-3xl p-8 text-white shadow-xl">
                            <div className="text-center mb-6">
                                <div className="text-5xl font-black mb-1">₪19</div>
                                <div className="text-teal-100 text-sm">לחודש</div>
                                <div className="text-teal-200 text-xs mt-1">= ₪228 לשנה (במקום ₪558)</div>
                            </div>
                            <div className="space-y-3">
                                {['דף עסק מקצועי', 'פרסום במייל לאלפי לקוחות', 'ניהול המלצות', 'לוח בקרה מלא', 'תמיכה אישית', 'ללא התחייבות'].map((f, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <CheckCircle className="w-4 h-4 text-teal-200 flex-shrink-0" />
                                        <span className="text-sm text-teal-50">{f}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-6 bg-amber-400/20 border border-amber-400/30 rounded-xl p-3 text-center">
                                <span className="text-amber-300 text-sm font-bold">🎁 200 הראשונים: 2 חודשים חינם!</span>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                                מה אומרים עסקים אחרים
                            </h3>
                            <div className="space-y-4">
                                {[
                                    { name: 'מאפיית דוד', text: 'הגענו ללקוחות חדשים שלא הכירו אותנו כלל!' },
                                    { name: 'עו"ד יוסף כהן', text: 'הפלטפורמה הביאה לי פניות רציניות מהיום הראשון.' },
                                ].map((t, i) => (
                                    <div key={i} className="border-r-2 border-teal-200 pr-3">
                                        <p className="text-slate-600 text-sm mb-1">"{t.text}"</p>
                                        <p className="text-xs text-slate-400 font-medium">— {t.name}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Bottom CTA */}
                <section className="text-center bg-slate-900 rounded-3xl p-12 text-white">
                    <h2 className="text-2xl md:text-3xl font-black mb-4">מוכן להתחיל?</h2>
                    <p className="text-slate-400 mb-8">הצטרף עכשיו ופרסם את העסק שלך בדקות</p>
                    <Button onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))} className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-10 h-14 text-lg shadow-xl">
                        התחל עכשיו - חינם לחודשיים
                        <ArrowLeft className="w-5 h-5 mr-2" />
                    </Button>
                </section>
            </div>
        </div>
    );
}