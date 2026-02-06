import React from 'react';
import { Shield, Check, Mail, Phone, MapPin, ExternalLink, User } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function AccessibilityStatement() {
    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-assistant" dir="rtl">
            <div className="max-w-4xl mx-auto bg-white shadow-sm rounded-2xl overflow-hidden border border-slate-100">
                <div className="bg-slate-900 p-8 text-white">
                    <div className="flex items-center gap-3 mb-4">
                        <Shield className="w-8 h-8 text-teal-400" />
                        <h1 className="text-3xl font-black">הצהרת נגישות</h1>
                    </div>
                    <p className="text-slate-300 max-w-2xl">
                        אנו ב"פרסום המונים" רואים חשיבות עליונה במתן שירות שוויוני ונגיש לכלל הגולשים, לרבות אנשים עם מוגבלויות.
                    </p>
                </div>

                <div className="p-8 space-y-8 text-slate-700 leading-relaxed">
                    
                    <section>
                        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <Check className="w-5 h-5 text-teal-600" />
                            תקינה ועמידה בדרישות
                        </h2>
                        <p className="mb-4">
                            אתר זה הותאם לדרישות תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), תשע"ג 2013, 
                            ולתקן הישראלי ת"י 5568 המבוסס על הנחיות WCAG 2.1 ברמה AA.
                        </p>
                        <p>
                            כמו כן, האתר תוכנן לעמוד בסטנדרטים הבינלאומיים המקובלים באירופה (EN 301 549) ובארה"ב (Section 508 ו-ADA), 
                            במטרה לאפשר גלישה נוחה לכל המשתמשים.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-slate-900 mb-4">התאמות הנגישות שבוצעו באתר</h2>
                        <ul className="list-disc list-inside space-y-2 marker:text-teal-500">
                            <li>התאמה מלאה לקוראי מסך (Screen Readers).</li>
                            <li>ניווט מלא באמצעות המקלדת (Tab, Enter, Arrows).</li>
                            <li>עיצוב ברור וניגודיות צבעים גבוהה לקריאות מיטבית.</li>
                            <li>שימוש בכותרות ותגיות מבניות (Semantic HTML) להבנת מבנה העמוד.</li>
                            <li>תמיכה בהגדלת טקסט ללא פגיעה בשימושיות האתר.</li>
                            <li>טקסט אלטרנטיבי (Alt Text) לתמונות וכפתורים גרפיים.</li>
                            <li>הימנעות משימוש ברכיבים מהבהבים או מרצדים המפריעים לחולי אפילפסיה.</li>
                            <li>תפריט נגישות ייעודי המאפשר התאמות אישיות (ניגודיות, גודל פונט ועוד).</li>
                        </ul>
                    </section>

                    <section className="bg-slate-50 p-6 rounded-xl border border-slate-100">
                        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <User className="w-5 h-5 text-teal-600" />
                            רכז נגישות ופרטי התקשרות
                        </h2>
                        <p className="mb-4">
                            אנו פועלים כל העת לשפר את נגישות האתר. אם נתקלתם בקושי לגלוש באתר או שיש לכם הערה בנושא, 
                            נשמח לשמוע מכם ולטפל בבעיה בהקדם.
                        </p>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <Mail className="w-5 h-5 text-slate-400" />
                                <span><strong>דוא"ל:</strong> support@pirsum-hamonim.co.il</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <Phone className="w-5 h-5 text-slate-400" />
                                <span><strong>טלפון:</strong> 050-0000000 (להחלפה במספר האמיתי)</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <MapPin className="w-5 h-5 text-slate-400" />
                                <span><strong>כתובת:</strong> משרדי החברה (דיגיטלי)</span>
                            </div>
                        </div>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-slate-900 mb-4">הסדרי נגישות פיזיים</h2>
                        <p>
                            היות והשירות ניתן באופן דיגיטלי בלבד, אין קבלת קהל פיזית במשרדינו. 
                            ניתן ליצור קשר דרך ערוצי התקשורת הדיגיטליים המפורטים לעיל לקבלת מענה מלא.
                        </p>
                    </section>

                    <div className="text-sm text-slate-500 pt-8 border-t border-slate-100">
                        עודכן לאחרונה: {new Date().toLocaleDateString('he-IL')}
                    </div>
                </div>
            </div>
        </div>
    );
}