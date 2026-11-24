import React, { useEffect } from 'react';
import { FileText, CheckCircle2, AlertCircle, Scale, Shield, UserCheck, AlertTriangle, Link as LinkIcon, Mail, ShoppingCart } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PRICE_TERMS } from '@/components/pricecomparison/PriceDisclaimer';

export default function TermsOfServicePage() {
    const { hash } = useLocation();
    // A link to #price-comparison opens the page at that section.
    useEffect(() => {
        if (!hash) return;
        const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
        return () => clearTimeout(t);
    }, [hash]);
    return (
        <div className="min-h-screen bg-[#F8F9FA] py-12 md:py-20">
            <div className="container mx-auto px-4 max-w-4xl">
                
                {/* Header */}
                <div className="text-center mb-16">
                    <div className="inline-flex items-center justify-center p-4 bg-slate-200/50 rounded-2xl mb-6">
                        <FileText className="w-10 h-10 text-slate-700" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                        תקנון האתר
                        <span className="text-teal-600 text-5xl">.</span>
                    </h1>
                    <p className="text-xl text-slate-500 max-w-2xl mx-auto">
                        התנאים וההגבלות לשימוש בפלטפורמת פרסום המונים.
                        <br/>
                        <span className="text-sm text-slate-400 mt-2 block">עדכון אחרון: נובמבר 2026</span>
                    </p>
                </div>

                {/* Content Sections */}
                <div className="space-y-8">
                    
                    <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                            <CheckCircle2 className="w-6 h-6 text-teal-600" />
                            1. קבלת התנאים
                        </h2>
                        <p className="text-slate-600 leading-relaxed text-lg">
                            השימוש באתר "פרסום המונים" מהווה הסכמה מלאה לתנאי השימוש המפורטים להלן. 
                            אם אינך מסכים לתנאים אלו, אנא הימנע משימוש באתר.
                        </p>
                    </div>

                    <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                            <Scale className="w-6 h-6 text-teal-600" />
                            2. תנאי השימוש באתר
                        </h2>
                        <div className="grid md:grid-cols-2 gap-8">
                            <div className="bg-slate-50 p-6 rounded-2xl">
                                <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                                    שימוש מותר
                                </h3>
                                <ul className="space-y-3 text-slate-600">
                                    <li className="flex items-start gap-2">• צפייה במידע על עסקים</li>
                                    <li className="flex items-start gap-2">• פרסום עסק עצמאי לפי ההנחיות</li>
                                    <li className="flex items-start gap-2">• כתיבת המלצות אמיתיות</li>
                                    <li className="flex items-start gap-2">• יצירת קשר הוגנת עם עסקים</li>
                                </ul>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-2xl">
                                <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5 text-red-500" />
                                    שימוש אסור
                                </h3>
                                <ul className="space-y-3 text-slate-600">
                                    <li className="flex items-start gap-2">• פרסום מידע כוזב או מטעה</li>
                                    <li className="flex items-start gap-2">• פעילות לא חוקית או פוגענית</li>
                                    <li className="flex items-start gap-2">• העתקת תוכן ללא אישור</li>
                                    <li className="flex items-start gap-2">• שליחת דואר זבל (ספאם)</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                            <UserCheck className="w-6 h-6 text-teal-600" />
                            3. אחריות ופרסום
                        </h2>
                        <div className="space-y-4 text-slate-600 leading-relaxed text-lg">
                            <p><strong>פרסום עסקים:</strong> כל פרסום חייב לעבור אישור מנהל. האחריות על תוכן הפרסום (טקסט ותמונות) חלה על המפרסם בלבד.</p>
                            <p><strong>המלצות:</strong> המלצות חייבות להיות אותנטיות. האתר שומר לעצמו את הזכות להסיר המלצות שנחשדות כמזויפות.</p>
                            <p><strong>קניין רוחני:</strong> כל התוכן והעיצוב באתר שייכים לבעלי האתר. אין להעתיק או להשתמש בתוכן ללא אישור.</p>
                        </div>
                    </div>

                    <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                            <Shield className="w-6 h-6 text-teal-600" />
                            4. הגבלת אחריות
                        </h2>
                        <p className="text-slate-600 leading-relaxed text-lg mb-4">
                            האתר משמש כפלטפורמה מקשרת בלבד. אנו לא אחראים לטיב השירות או המוצרים של העסקים המפורסמים, ולא לתוכן שנוצר על ידי המשתמשים.
                        </p>
                        <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-amber-800 text-sm">
                            השימוש באתר הוא על אחריות המשתמש בלבד. האתר מסופק במתכונת AS-IS.
                        </div>
                    </div>

                    <div id="price-comparison" className="scroll-mt-24 bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                            <ShoppingCart className="w-6 h-6 text-teal-600" />
                            5. השוואת מחירים ורשימת קניות
                        </h2>
                        <ol className="space-y-4 text-slate-600 leading-relaxed text-lg">
                            {PRICE_TERMS.map(([title, text], i) => (
                                <li key={title}><strong>{i + 1}. {title}:</strong> {text}</li>
                            ))}
                        </ol>
                    </div>

                    {/* Contact CTA */}
                    <div className="bg-slate-900 text-white p-8 md:p-12 rounded-3xl text-center">
                        <h3 className="text-2xl font-bold mb-4">יש לך שאלות נוספות?</h3>
                        <p className="text-slate-300 mb-8">אנחנו זמינים לכל שאלה או הבהרה לגבי תנאי השימוש</p>
                        <Link to="/Contact" className="inline-flex items-center gap-2 bg-white text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-slate-100 transition-colors">
                            <Mail className="w-5 h-5" />
                            צור קשר
                        </Link>
                    </div>

                </div>
            </div>
        </div>
    );
}