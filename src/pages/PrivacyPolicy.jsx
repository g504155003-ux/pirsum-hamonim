import React from 'react';
import { Shield, Lock, Eye, Database, Mail, UserCheck, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicyPage() {
    return (
        <div className="min-h-screen bg-[#F8F9FA] py-12 md:py-20">
            <div className="container mx-auto px-4 max-w-4xl">
                
                {/* Header */}
                <div className="text-center mb-16">
                    <div className="inline-flex items-center justify-center p-4 bg-teal-500/10 rounded-2xl mb-6">
                        <Shield className="w-10 h-10 text-teal-600" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                        מדיניות פרטיות
                        <span className="text-teal-600 text-5xl">.</span>
                    </h1>
                    <p className="text-xl text-slate-500 max-w-2xl mx-auto">
                        אנו מחויבים להגן על הפרטיות שלך. 
                        כאן תוכל לקרוא כיצד אנחנו אוספים, משתמשים ושומרים על המידע שלך.
                    </p>
                </div>

                {/* Content Sections */}
                <div className="space-y-8">
                    
                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm h-full">
                            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-6">
                                <Database className="w-6 h-6 text-blue-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900 mb-4">איסוף מידע</h2>
                            <ul className="space-y-3 text-slate-600">
                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-slate-900 min-w-20">פרטים:</span> 
                                    שם, אימייל, טלפון (בעת רישום/יצירת קשר)
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-slate-900 min-w-20">עסקים:</span> 
                                    מידע על העסק, תמונות, מיקום
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="font-bold text-slate-900 min-w-20">טכני:</span> 
                                    נתוני שימוש, כתובת IP, עוגיות (Cookies)
                                </li>
                            </ul>
                        </div>

                        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm h-full">
                            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mb-6">
                                <Eye className="w-6 h-6 text-purple-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900 mb-4">שימוש במידע</h2>
                            <ul className="space-y-3 text-slate-600">
                                <li className="flex items-start gap-2">• אספקת השירותים וניהול חשבונך</li>
                                <li className="flex items-start gap-2">• שיפור חווית המשתמש והאתר</li>
                                <li className="flex items-start gap-2">• תקשורת ועדכונים שוטפים</li>
                                <li className="flex items-start gap-2">• אבטחת האתר ומניעת הונאות</li>
                            </ul>
                        </div>
                    </div>

                    <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center">
                                <Lock className="w-6 h-6 text-teal-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900">אבטחה ושיתוף מידע</h2>
                        </div>
                        <div className="space-y-6 text-slate-600 text-lg leading-relaxed">
                            <p>
                                אנחנו <span className="font-bold text-slate-900">לא מוכרים</span> את המידע האישי שלך לצדדים שלישיים.
                            </p>
                            <p>
                                המידע משותף רק במקרים הכרחיים: הצגת פרטי עסק לציבור המשתמשים, שימוש בספקי שירות אמינים (כגון שירותי מייל), או כנדרש על פי חוק.
                            </p>
                            <div className="bg-slate-50 p-6 rounded-2xl flex items-start gap-4">
                                <Shield className="w-6 h-6 text-teal-600 mt-1 shrink-0" />
                                <p className="text-sm md:text-base">
                                    אנו נוקטים באמצעי אבטחה מתקדמים להגנה על המידע שלך, כולל הצפנה ושרתים מאובטחים. עם זאת, אין אבטחה הרמטית באינטרנט.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                                <UserCheck className="w-6 h-6 text-amber-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900">הזכויות שלך</h2>
                        </div>
                        <p className="text-slate-600 text-lg mb-6">
                            יש לך שליטה מלאה על המידע שלך. אתה רשאי לבקש בכל עת:
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="p-4 bg-slate-50 rounded-xl text-center font-bold text-slate-700">עיון במידע</div>
                            <div className="p-4 bg-slate-50 rounded-xl text-center font-bold text-slate-700">תיקון פרטים</div>
                            <div className="p-4 bg-slate-50 rounded-xl text-center font-bold text-slate-700">מחיקת מידע</div>
                            <div className="p-4 bg-slate-50 rounded-xl text-center font-bold text-slate-700">הסרה מתפוצה</div>
                        </div>
                    </div>

                    {/* Contact CTA */}
                    <div className="mt-12 text-center">
                        <p className="text-slate-500 mb-4">יש לך שאלות בנוגע לפרטיות?</p>
                        <Link to="/Contact" className="text-teal-600 font-bold hover:underline inline-flex items-center gap-2">
                            צור איתנו קשר
                            <Mail className="w-4 h-4" />
                        </Link>
                    </div>

                </div>
            </div>
        </div>
    );
}