import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle, Star, Zap, Shield, Users, TrendingUp, ArrowLeft, Building2, MapPin, Tag, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const BENEFITS = [
    { icon: Users, title: 'קהילה של אלפי משתמשים', desc: 'הגיעו לאלפי לקוחות פוטנציאליים בקהילה החרדית' },
    { icon: TrendingUp, title: 'חשיפה מקסימלית', desc: 'דף עסק מלא עם תמונות, טלפון, אתר וקטגוריות' },
    { icon: Shield, title: 'מהיר וקל', desc: 'רישום בפחות מ-5 דקות, ללא ידע טכני' },
    { icon: Zap, title: 'מחיר שלא תאמין', desc: 'רק 19 ₪ לחודש - הכי זול בשוק!' },
];

export default function JoinUs() {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category');
    const city = params.get('city');

    const [businessCount, setBusinessCount] = useState(null);
    const [user, setUser] = useState(null);

    useEffect(() => {
        // Set SEO
        const title = category && city
            ? `הצטרף כ${category} ב${city} | פרסום המונים`
            : category
            ? `הצטרף כ${category} | פרסום המונים`
            : 'הצטרף לפרסום המונים | פרסם את העסק שלך';
        document.title = title;

        const desc = category && city
            ? `פרסם את העסק שלך בתחום ${category} ב${city}. הצטרף לפלטפורמה המובילה לעסקים חרדיים - 2 חודשים ראשונים חינם!`
            : 'הצטרף לפלטפורמה המובילה לעסקים בקהילה החרדית. 200 עסקים ראשונים מקבלים 2 חודשים חינם!';
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
        meta.content = desc;

        // Load data
        const loadData = async () => {
            try {
                const u = await base44.auth.me().catch(() => null);
                setUser(u);

                if (category || city) {
                    const all = await base44.entities.Business.filter({ is_active: true });
                    const filtered = all.filter(b => {
                        const hasCategory = !category || (b.categories || []).includes(category) || b.main_category === category;
                        const hasCity = !city || (b.locations || []).includes(city);
                        return hasCategory && hasCity;
                    });
                    setBusinessCount(filtered.length);
                }
            } catch (err) {
                console.error(err);
            }
        };
        loadData();
    }, [category, city]);

    const headingText = () => {
        if (category && city) return `הצטרף כ${category} ב${city}`;
        if (category) return `הצטרף כ${category} לפרסום המונים`;
        if (city) return `פרסם את העסק שלך ב${city}`;
        return 'פרסם את העסק שלך עכשיו';
    };

    const subText = () => {
        if (category && city) {
            if (businessCount === 0) return `אין עדיין עסקים ב${category} ב${city}. היה הראשון וקבל חשיפה מלאה!`;
            if (businessCount > 0) return `הצטרף ל-${businessCount} עסקים שכבר מפרסמים ב${category} ב${city}`;
        }
        return 'הפלטפורמה המובילה לעסקים בקהילה החרדית. 200 עסקים ראשונים - 2 חודשים חינם!';
    };

    return (
        <div className="min-h-screen bg-slate-50" dir="rtl">
            {/* Hero */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 text-white pt-16 pb-24 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-500/10 via-transparent to-transparent" />
                <div className="container mx-auto px-4 max-w-4xl relative">
                    {/* Breadcrumb */}
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-6">
                        <Link to={createPageUrl("Home")} className="hover:text-white transition-colors">דף הבית</Link>
                        {category && (
                            <>
                                <ChevronLeft className="w-4 h-4" />
                                <span className="text-slate-300">{category}</span>
                            </>
                        )}
                        {city && (
                            <>
                                <ChevronLeft className="w-4 h-4" />
                                <span className="text-slate-300">{city}</span>
                            </>
                        )}
                        <ChevronLeft className="w-4 h-4" />
                        <span className="text-white">הצטרף אלינו</span>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-5">
                        <Badge className="bg-amber-400 text-amber-950 border-0 font-black text-sm px-3 py-1 animate-pulse">
                            🎁 מבצע השקה
                        </Badge>
                        {category && <Badge className="bg-teal-600/80 text-white border-0"><Tag className="w-3 h-3 ml-1" />{category}</Badge>}
                        {city && <Badge className="bg-slate-600/80 text-white border-0"><MapPin className="w-3 h-3 ml-1" />{city}</Badge>}
                    </div>

                    <h1 className="text-3xl md:text-5xl font-black leading-tight mb-4">
                        {headingText()}
                    </h1>
                    <p className="text-slate-300 text-lg md:text-xl mb-8 max-w-2xl">{subText()}</p>

                    <div className="flex flex-col sm:flex-row gap-4">
                        <Button
                            onClick={() => user ? window.location.href = createPageUrl("Dashboard") : base44.auth.redirectToLogin(createPageUrl("Dashboard"))}
                            className="bg-teal-500 hover:bg-teal-400 text-white font-black text-lg px-8 h-14 rounded-xl shadow-xl shadow-teal-500/30 border-0"
                        >
                            <Building2 className="w-5 h-5 ml-2" />
                            {user ? 'עבור ללוח הבקרה' : 'פרסם עסק עכשיו - חינם!'}
                        </Button>
                        {category && city && (
                            <Link to={`${createPageUrl("CategoryCity")}?category=${encodeURIComponent(category)}&city=${encodeURIComponent(city)}`}>
                                <Button variant="outline" className="border-slate-500 text-white hover:bg-white/10 h-14 px-6 text-base">
                                    ראה עסקים קיימים <ArrowLeft className="w-4 h-4 mr-2" />
                                </Button>
                            </Link>
                        )}
                    </div>

                    <p className="text-slate-400 text-sm mt-4">
                        ✅ ללא כרטיס אשראי · ✅ 200 עסקים ראשונים - 2 חודשים חינם · ✅ ביטול בכל עת
                    </p>
                </div>
            </div>

            {/* Benefits */}
            <div className="container mx-auto px-4 max-w-4xl -mt-10 relative z-10 mb-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {BENEFITS.map(({ icon: Icon, title, desc }) => (
                        <div key={title} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 text-center hover:shadow-md transition-shadow">
                            <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                                <Icon className="w-5 h-5 text-teal-600" />
                            </div>
                            <h3 className="font-bold text-slate-900 text-sm mb-1">{title}</h3>
                            <p className="text-xs text-slate-500">{desc}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Pricing */}
            <div className="container mx-auto px-4 max-w-4xl mb-16">
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="bg-gradient-to-r from-teal-600 to-teal-700 p-6 text-white text-center">
                        <h2 className="text-2xl font-black mb-1">מחיר שטוב מדי להיות אמיתי</h2>
                        <p className="text-teal-100">אבל הוא אמיתי לחלוטין</p>
                    </div>
                    <div className="p-8">
                        <div className="text-center mb-8">
                            <div className="flex items-end justify-center gap-2 mb-2">
                                <span className="text-6xl font-black text-slate-900">19</span>
                                <div className="text-right mb-2">
                                    <span className="text-2xl font-bold text-slate-700">₪</span>
                                    <span className="block text-sm text-slate-500">לחודש</span>
                                </div>
                            </div>
                            <p className="text-slate-500 text-sm">228 ₪ לשנה במקום 558 ₪</p>
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200 mt-2">
                                200 עסקים ראשונים - 2 חודשים ראשונים חינם!
                            </Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
                            {[
                                'דף עסק מלא עם תמונות',
                                'הופעה בתוצאות חיפוש',
                                'מספר טלפון + וואטסאפ',
                                'קישור לאתר שלך',
                                'קבלת המלצות ודירוגים',
                                'קבלת פניות מהאתר',
                                'קבצי PDF וקטלוגים',
                                'תמונת מבצע זמנית',
                            ].map(feature => (
                                <div key={feature} className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-teal-500 flex-shrink-0" />
                                    <span className="text-sm text-slate-700">{feature}</span>
                                </div>
                            ))}
                        </div>
                        <Button
                            onClick={() => user ? window.location.href = createPageUrl("Dashboard") : base44.auth.redirectToLogin(createPageUrl("Dashboard"))}
                            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-black text-lg h-14 rounded-xl"
                        >
                            {user ? 'עבור ללוח הבקרה' : 'התחל עכשיו בחינם'}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Testimonials placeholder */}
            <div className="container mx-auto px-4 max-w-4xl mb-16">
                <h2 className="text-2xl font-bold text-slate-900 text-center mb-8">מה אומרים עלינו</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                        { name: 'יוסף כ.', text: 'מאז שהצטרפתי לפרסום המונים, הכפלתי את מספר הלקוחות שלי תוך חודש!' },
                        { name: 'שרה מ.', text: 'הפלטפורמה הכי קלה לשימוש שיש. המחיר שלהם פשוט לא הגיוני בטוב.' },
                        { name: 'אברהם ל.', text: 'אני ממליץ לכל בעל עסק חרדי. החשיפה פשוט מדהימה.' },
                    ].map(({ name, text }) => (
                        <div key={name} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                            <div className="flex gap-1 mb-3">
                                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />)}
                            </div>
                            <p className="text-sm text-slate-600 mb-3 leading-relaxed">"{text}"</p>
                            <p className="text-sm font-bold text-slate-800">{name}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}