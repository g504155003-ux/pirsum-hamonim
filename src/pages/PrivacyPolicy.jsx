import React from 'react';
import { Shield, Lock, Eye, Trash2, Database, Mail } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PrivacyPolicyPage() {
    return (
        <div className="max-w-4xl mx-auto py-8">
            {/* Hero Section */}
            <div className="text-center mb-12">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full mb-6 shadow-lg">
                    <Shield className="w-10 h-10 text-white" />
                </div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent mb-4">
                    מדיניות פרטיות
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    אנו מחויבים להגן על פרטיותך ולשמור על המידע שלך בצורה בטוחה ואחראית
                </p>
            </div>

            <div className="space-y-6">
                {/* איסוף מידע */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Database className="w-6 h-6 text-purple-600" />
                            איסוף מידע
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            אנו אוספים מידע שאתה מספק לנו במהלך השימוש באתר "פרסום המונים", כולל:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mr-4">
                            <li><strong>פרטים אישיים:</strong> שם, כתובת דוא"ל, מספר טלפון</li>
                            <li><strong>פרטי עסק:</strong> שם העסק, תיאור, מיקום, קטגוריות, תמונות</li>
                            <li><strong>מידע טכני:</strong> כתובת IP, סוג דפדפן, התקן, זמן שהייה באתר</li>
                            <li><strong>נתוני שימוש:</strong> דפים שביקרת, חיפושים, לחיצות על עסקים</li>
                        </ul>
                    </CardContent>
                </Card>

                {/* שימוש במידע */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Eye className="w-6 h-6 text-purple-600" />
                            שימוש במידע
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            אנו משתמשים במידע שלך למטרות הבאות:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mr-4">
                            <li>לספק ולשפר את השירותים שלנו</li>
                            <li>לאפשר לך לפרסם ולנהל את העסק שלך באתר</li>
                            <li>לשלוח הודעות פרסומיות והמלצות למשתמשים אחרים (בהסכמתך)</li>
                            <li>לתקשר איתך בנוגע לשירותים ולעדכונים</li>
                            <li>למנוע שימוש לרעה ולהבטיח את אבטחת האתר</li>
                            <li>לנתח ולשפר את חווית המשתמש באתר</li>
                        </ul>
                    </CardContent>
                </Card>

                {/* שיתוף מידע */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Mail className="w-6 h-6 text-purple-600" />
                            שיתוף מידע
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            אנו <strong>לא נמכור או נשכיר</strong> את המידע האישי שלך לצדדים שלישיים.
                        </p>
                        <p>
                            עם זאת, אנו עשויים לשתף מידע במצבים הבאים:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mr-4">
                            <li><strong>עסקים מפורסמים:</strong> פרטי עסק (לא מידע אישי של בעל העסק) מוצגים לכלל המשתמשים באתר</li>
                            <li><strong>משלוח דוא"ל:</strong> כתובות דוא"ל עשויות להישלח למשתמשים אחרים לצורך קידום (בהסכמתך המפורשת)</li>
                            <li><strong>ספקי שירות:</strong> שימוש בספקי שירות חיצוניים (אחסון, שליחת מיילים) שמחויבים לשמור על סודיות המידע</li>
                            <li><strong>דרישות חוק:</strong> כאשר נדרש על פי חוק או בהליך משפטי</li>
                        </ul>
                    </CardContent>
                </Card>

                {/* אבטחת מידע */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Lock className="w-6 h-6 text-purple-600" />
                            אבטחת מידע
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            אנו נוקטים באמצעי אבטחה סבירים כדי להגן על המידע שלך מפני גישה לא מורשית, שימוש לרעה, אובדן או גניבה:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mr-4">
                            <li>הצפנת מידע רגיש</li>
                            <li>שרתים מאובטחים ומוגנים</li>
                            <li>הגבלת גישה למידע אישי רק לאנשים מורשים</li>
                            <li>עדכונים שוטפים של מערכות האבטחה</li>
                        </ul>
                        <p className="text-sm text-gray-600">
                            שים לב: אף שאנו עושים כל שביכולתנו להגן על המידע שלך, אין אבטחה מושלמת באינטרנט.
                        </p>
                    </CardContent>
                </Card>

                {/* זכויותיך */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Trash2 className="w-6 h-6 text-purple-600" />
                            הזכויות שלך
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            לך יש את הזכויות הבאות לגבי המידע האישי שלך:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mr-4">
                            <li><strong>עיון:</strong> לבקש לראות את המידע שאנו שומרים עליך</li>
                            <li><strong>תיקון:</strong> לבקש לתקן מידע לא מדויק</li>
                            <li><strong>מחיקה:</strong> לבקש למחוק את המידע שלך (בכפוף להגבלות חוקיות)</li>
                            <li><strong>התנגדות:</strong> להתנגד לעיבוד מידע מסוים</li>
                            <li><strong>ביטול הסכמה:</strong> לבטל הסכמה לקבלת מיילים פרסומיים בכל עת</li>
                        </ul>
                        <p className="mt-4">
                            לשימוש בזכויות אלו, אנא פנה אלינו דרך עמוד <a href="/Contact" className="text-purple-600 hover:underline font-semibold">צור קשר</a>.
                        </p>
                    </CardContent>
                </Card>

                {/* עוגיות (Cookies) */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">
                            עוגיות (Cookies)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            האתר משתמש בעוגיות (cookies) ונתונים מקומיים (localStorage) כדי:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mr-4">
                            <li>לשמור על העדפות המשתמש (כמו עסקים מועדפים)</li>
                            <li>לשפר את חווית השימוש באתר</li>
                            <li>לנתח תנועה ושימוש באתר</li>
                        </ul>
                        <p>
                            ניתן לחסום עוגיות בהגדרות הדפדפן שלך, אך זה עשוי להשפיע על פונקציונליות מסוימת באתר.
                        </p>
                    </CardContent>
                </Card>

                {/* שינויים במדיניות */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">
                            שינויים במדיניות פרטיות
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            אנו שומרים לעצמנו את הזכות לעדכן מדיניות פרטיות זו מעת לעת. שינויים מהותיים יפורסמו באתר ו/או יישלחו אליך בדוא"ל.
                        </p>
                        <p className="font-semibold">
                            תאריך עדכון אחרון: ינואר 2026
                        </p>
                    </CardContent>
                </Card>

                {/* יצירת קשר */}
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                    <CardHeader>
                        <CardTitle className="text-2xl text-purple-800">
                            שאלות?
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-gray-700 leading-relaxed">
                        <p>
                            אם יש לך שאלות או חששות לגבי מדיניות הפרטיות שלנו, אנא צור איתנו קשר דרך <a href="/Contact" className="text-purple-600 hover:underline font-semibold">עמוד יצירת הקשר</a>.
                        </p>
                        <p className="mt-2">
                            אנו מחויבים לענות לפניותיך בהקדם האפשרי ולטפל בכל בקשה הקשורה לפרטיותך.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}