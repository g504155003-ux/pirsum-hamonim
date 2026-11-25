import React from 'react';
import { Shield, Lock, Eye, Database, Mail, UserCheck, AlertCircle, CheckCircle, FileText, Users, Globe, Info } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicyPage() {
    return (
        <div className="min-h-screen bg-[#F8F9FA] py-12 md:py-20" dir="rtl">
            <div className="container mx-auto px-4 max-w-4xl">

                {/* Header */}
                <div className="text-center mb-16">
                    <div className="inline-flex items-center justify-center p-4 bg-teal-500/10 rounded-2xl mb-6">
                        <Shield className="w-10 h-10 text-teal-600" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 tracking-tight">
                        מדיניות פרטיות
                        <span className="text-teal-600 text-5xl">.</span>
                    </h1>
                    <p className="text-base text-slate-500 max-w-2xl mx-auto">
                        עודכן לאחרונה: פברואר 2026 | בהתאם לתיקון 13 לחוק הגנת הפרטיות, התשמ"א–1981
                    </p>
                </div>

                <div className="space-y-6">

                    {/* Section 1 - כללי */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Info className="w-5 h-5 text-slate-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">1. כללי</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-3 text-[15px]">
                            <p>
                                ברוכים הבאים לאתר <strong className="text-slate-800">פרסום המונים</strong> (להלן: "האתר"), המופעל על ידי פרסום המונים (להלן: "החברה", "אנו", "אנחנו").
                            </p>
                            <p>
                                מדיניות פרטיות זו מתארת את האופן שבו אנו אוספים, משתמשים, מאחסנים ומגנים על המידע האישי שלך, בהתאם לחוק הגנת הפרטיות, התשמ"א–1981 ותיקון 13 לחוק.
                            </p>
                            <p>
                                <strong className="text-slate-800">מסירת המידע נעשית מרצון חופשי.</strong> לא חלה עליך חובה חוקית למסור לנו את המידע האישי שלך. עם זאת, ללא מסירת פרטים מסוימים לא יהיה ניתן לספק לך את השירותים המבוקשים.
                            </p>
                        </div>
                    </div>

                    {/* Section 2 - מידע הנאסף */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Database className="w-5 h-5 text-blue-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">2. איזה מידע נאסף</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-4 text-[15px]">
                            <div>
                                <h3 className="font-bold text-slate-800 mb-2">א. בעלי עסקים הנרשמים לאתר:</h3>
                                <ul className="space-y-1 pr-4">
                                    <li>• שם מלא וכתובת דוא"ל (עם ההרשמה)</li>
                                    <li>• שם העסק, תיאורו, קטגוריה, מיקום וכתובת פיזית</li>
                                    <li>• מספרי טלפון ואתר אינטרנט של העסק</li>
                                    <li>• תמונות וקבצי PDF שהועלו לדף העסק</li>
                                    <li>• נתוני פרסום ושליחת מיילים (כמות נמענים, תאריכי שליחה)</li>
                                </ul>
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 mb-2">ב. גולשים הפונים לעסקים דרך האתר:</h3>
                                <ul className="space-y-1 pr-4">
                                    <li>• שם מלא וכתובת דוא"ל (בעת מילוי טופס פנייה לעסק)</li>
                                    <li>• תוכן ההודעה שנשלחה</li>
                                </ul>
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 mb-2">ג. נתוני גלישה ומידע טכני (לכל המשתמשים):</h3>
                                <ul className="space-y-1 pr-4">
                                    <li>• כתובת IP ונתוני דפדפן</li>
                                    <li>• עוגיות (Cookies) ונתוני שימוש באתר</li>
                                    <li>• עמודים שנצפו, זמן שהייה ומקור ההגעה לאתר</li>
                                    <li>• נתוני Google Analytics (ראה סעיף 5)</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Section 3 - מטרות האיסוף */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Eye className="w-5 h-5 text-purple-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">3. מטרות השימוש במידע</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-2 text-[15px]">
                            <p>אנו משתמשים במידע שנאסף אך ורק למטרות הבאות:</p>
                            <ul className="space-y-2 pr-4 mt-3">
                                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" /><span>פרסום העסק ופרטיו לציבור הגולשים באתר</span></li>
                                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" /><span>העברת פניות גולשים לבעלי העסקים</span></li>
                                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" /><span>שליחת עדכונים ומיילים פרסומיים לנמענים שבעל העסק הזין (בכפוף להסכמת הנמען)</span></li>
                                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" /><span>שיפור חווית המשתמש, ניתוח תנועה ופיתוח האתר</span></li>
                                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" /><span>אבטחת האתר ומניעת שימוש לרעה</span></li>
                                <li className="flex items-start gap-2"><CheckCircle className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" /><span>מענה לפניות ובקשות תמיכה</span></li>
                            </ul>
                        </div>
                    </div>

                    {/* Section 4 - העברת מידע לצד ג' */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Users className="w-5 h-5 text-amber-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">4. העברת מידע לצדדים שלישיים</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-3 text-[15px]">
                            <p>אנו <strong className="text-slate-800">לא מוכרים ולא מעבירים</strong> את המידע האישי שלך לצדדים שלישיים לצרכי שיווק. המידע עשוי לעבור בידי הגורמים הבאים בלבד, לצרכי תפעול השירות:</p>
                            <ul className="space-y-3 pr-4 mt-3">
                                <li className="sm:flex sm:items-start sm:gap-2">
                                    <span className="block font-bold text-slate-800 sm:min-w-fit">Base44 (תשתית אחסון ומסד נתונים):</span>
                                    <span>פלטפורמת הפיתוח המאחסנת את נתוני האתר.</span>
                                </li>
                                <li className="sm:flex sm:items-start sm:gap-2">
                                    <span className="block font-bold text-slate-800 sm:min-w-fit">Resend (שירות דוא"ל):</span>
                                    <span>משמש לשליחת מיילים מהאתר (עדכונים, הודעות פרסום).</span>
                                </li>
                                <li className="sm:flex sm:items-start sm:gap-2">
                                    <span className="block font-bold text-slate-800 sm:min-w-fit">Google Analytics:</span>
                                    <span>כלי אנליטיקה המסייע לנו להבין כיצד הגולשים משתמשים באתר. Google עשויה לאחסן נתוני גלישה אנונימיים. ניתן לבטל מעקב זה דרך <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-teal-600 underline">תוסף הביטול של Google</a>.</span>
                                </li>
                                <li className="sm:flex sm:items-start sm:gap-2">
                                    <span className="block font-bold text-slate-800 sm:min-w-fit">רשויות מוסמכות:</span>
                                    <span>במקרים בהם נדרש על פי חוק, צו שיפוטי, או לצורך הגנה על זכויות החברה.</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Section 5 - עוגיות */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Globe className="w-5 h-5 text-orange-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">5. עוגיות (Cookies)</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-3 text-[15px]">
                            <p>האתר משתמש בעוגיות (קבצים קטנים המאוחסנים בדפדפן שלך) לצרכים הבאים:</p>
                            <ul className="space-y-2 pr-4">
                                <li>• <strong>עוגיות הכרחיות:</strong> נדרשות לתפקוד בסיסי של האתר (התחברות, שמירת הגדרות).</li>
                                <li>• <strong>עוגיות אנליטיות:</strong> Google Analytics – מאפשרות ניתוח תנועה ושיפור האתר.</li>
                                <li>• <strong>עוגיות פונקציונליות:</strong> שמירת העדפות המשתמש.</li>
                            </ul>
                            <p>בכניסה לאתר לראשונה, תוצג לך הודעת הסכמה לשימוש בעוגיות. ניתן לבטל עוגיות לא הכרחיות בכל עת דרך הגדרות הדפדפן.</p>
                        </div>
                    </div>

                    {/* Section 6 - אבטחה */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Lock className="w-5 h-5 text-teal-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">6. אבטחת מידע</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-3 text-[15px]">
                            <p>אנו נוקטים באמצעי אבטחה מתקדמים להגנה על המידע שלך, לרבות הצפנת SSL, שרתים מאובטחים והגבלת גישה לנתונים. עם זאת, אין אבטחה הרמטית ברשת האינטרנט ואיננו יכולים להבטיח הגנה מוחלטת.</p>
                            <p>אנו שומרים את המידע כל עוד הוא נדרש לאספקת השירות, ולא מעבר לכך.</p>
                        </div>
                    </div>

                    {/* Section 7 - זכויות */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center flex-shrink-0">
                                <UserCheck className="w-5 h-5 text-green-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">7. זכויותיך לפי חוק הגנת הפרטיות</h2>
                        </div>
                        <div className="text-slate-600 leading-relaxed space-y-4 text-[15px]">
                            <p>בהתאם לתיקון 13 לחוק הגנת הפרטיות, התשמ"א–1981, יש לך הזכויות הבאות:</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                    <h4 className="font-bold text-slate-800 mb-1">זכות עיון</h4>
                                    <p className="text-sm">לקבל עותק של המידע האישי שנשמר עליך במאגרי המידע שלנו.</p>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                    <h4 className="font-bold text-slate-800 mb-1">זכות תיקון</h4>
                                    <p className="text-sm">לבקש תיקון של מידע שגוי, לא מדויק, לא מעודכן או לא שלם.</p>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                    <h4 className="font-bold text-slate-800 mb-1">זכות מחיקה</h4>
                                    <p className="text-sm">לבקש מחיקה של המידע שלך, ככל שלא קיימת חובה חוקית לשמירתו.</p>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                    <h4 className="font-bold text-slate-800 mb-1">זכות הסרה מרשימת תפוצה</h4>
                                    <p className="text-sm">לבקש הסרה מרשימות דיוור בכל עת ללא צורך בהנמקה.</p>
                                </div>
                            </div>
                            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mt-2">
                                <p className="text-sm text-blue-800">
                                    <strong>כיצד לממש את זכויותיך?</strong> שלח בקשה בכתב אל:{' '}
                                    <a href="mailto:info@pirsum-hamonim.com" className="font-bold underline">info@pirsum-hamonim.com</a>.
                                    אנו נענה תוך 30 יום מקבלת הבקשה.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Section 8 - שינויים במדיניות */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                <FileText className="w-5 h-5 text-slate-600" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">8. שינויים במדיניות הפרטיות</h2>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-[15px]">
                            אנו עשויים לעדכן מדיניות פרטיות זו מעת לעת. שינויים מהותיים יפורסמו באתר ויישלח עדכון לבעלי העסקים הרשומים. המשך השימוש באתר לאחר פרסום שינויים מהווה הסכמה למדיניות המעודכנת.
                        </p>
                    </div>

                    {/* Contact CTA */}
                    <div className="mt-8 text-center py-8 bg-white rounded-3xl border border-slate-100 shadow-sm">
                        <p className="text-slate-500 mb-2 text-base">יש לך שאלות בנוגע לפרטיות שלך?</p>
                        <p className="text-slate-400 text-sm mb-4">ממונה הגנת הפרטיות שלנו זמין לכל שאלה ובקשה.</p>
                        <a href="mailto:info@pirsum-hamonim.com" className="text-teal-600 font-bold hover:underline inline-flex items-center gap-2 text-base">
                            info@pirsum-hamonim.com
                            <Mail className="w-4 h-4" />
                        </a>
                    </div>

                </div>
            </div>
        </div>
    );
}