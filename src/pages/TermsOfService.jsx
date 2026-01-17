import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, AlertCircle, CheckCircle, XCircle, Scale } from 'lucide-react';

export default function TermsOfServicePage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4">
            <div className="max-w-4xl mx-auto">
                {/* Hero Section */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full mb-6">
                        <FileText className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent mb-4">
                        תקנון האתר
                    </h1>
                    <p className="text-gray-600 text-lg">
                        התנאים וההגבלות לשימוש באתר פרסום המונים
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                        עדכון אחרון: ינואר 2026
                    </p>
                </div>

                {/* Content Cards */}
                <div className="space-y-6">
                    {/* קבלת התנאים */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <CheckCircle className="w-6 h-6" />
                                קבלת התנאים
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                            <p>
                                השימוש באתר "פרסום המונים" מהווה הסכמה מלאה לתנאי השימוש המפורטים להלן. 
                                אם אינך מסכים לתנאים אלו, אנא הימנע משימוש באתר.
                            </p>
                        </CardContent>
                    </Card>

                    {/* הגדרות */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <AlertCircle className="w-6 h-6" />
                                הגדרות
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-gray-700 leading-relaxed">
                            <ul className="list-disc list-inside space-y-2 mr-4">
                                <li><strong>"האתר"</strong> - אתר פרסום המונים לעסקים חרדיים</li>
                                <li><strong>"משתמש"</strong> - כל אדם המשתמש באתר, בין אם רשום ובין אם לא</li>
                                <li><strong>"בעל עסק"</strong> - משתמש רשום שמפרסם עסק באתר</li>
                                <li><strong>"תוכן"</strong> - כל מידע, טקסט, תמונות וקבצים המוצגים באתר</li>
                            </ul>
                        </CardContent>
                    </Card>

                    {/* תנאי שימוש */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <Scale className="w-6 h-6" />
                                תנאי השימוש באתר
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                            <div>
                                <h3 className="font-bold text-lg mb-2">שימוש מותר:</h3>
                                <ul className="list-disc list-inside space-y-2 mr-4">
                                    <li>צפייה במידע על עסקים מפורסמים באתר</li>
                                    <li>פרסום עסק עצמאי בהתאם להנחיות</li>
                                    <li>כתיבת המלצות אמיתיות על עסקים</li>
                                    <li>שמירת עסקים מועדפים</li>
                                    <li>יצירת קשר עם בעלי עסקים דרך האתר</li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="font-bold text-lg mb-2">שימוש אסור:</h3>
                                <ul className="list-disc list-inside space-y-2 mr-4">
                                    <li>פרסום מידע כاזב או מטעה על עסקים</li>
                                    <li>שימוש באתר למטרות בלתי חוקיות</li>
                                    <li>העתקת תוכן האתר ללא אישור</li>
                                    <li>פגיעה בתפעול התקין של האתר</li>
                                    <li>שליחת דואר זבל או תוכן פוגעני</li>
                                    <li>כתיבת המלצות מזויפות או בתמורה</li>
                                    <li>ניסיון לפרוץ או לגשת למידע של משתמשים אחרים</li>
                                </ul>
                            </div>
                        </CardContent>
                    </Card>

                    {/* רישום וחשבון משתמש */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <CheckCircle className="w-6 h-6" />
                                רישום וחשבון משתמש
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-gray-700 leading-relaxed">
                            <ul className="list-disc list-inside space-y-2 mr-4">
                                <li>עליך לספק מידע אמיתי ומדויק בעת הרישום</li>
                                <li>אתה אחראי לשמירה על סודיות פרטי החשבון שלך</li>
                                <li>אתה אחראי לכל פעילות המתבצעת תחת חשבונך</li>
                                <li>עליך להודיע לנו מיד על כל שימוש בלתי מורשה בחשבונך</li>
                                <li>אנו שומרים את הזכות לסרב לרישום או להשעות חשבון ללא הודעה מוקדמת</li>
                            </ul>
                        </CardContent>
                    </Card>

                    {/* פרסום עסקים */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <AlertCircle className="w-6 h-6" />
                                פרסום עסקים באתר
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                            <div>
                                <h3 className="font-bold text-lg mb-2">כללי פרסום:</h3>
                                <ul className="list-disc list-inside space-y-2 mr-4">
                                    <li>כל פרסום עסק חייב לעבור אישור ממנהל האתר</li>
                                    <li>יש לספק מידע מלא, מדויק ומעודכן על העסק</li>
                                    <li>אסור לפרסם תוכן פוגעני, לא חוקי או לא מוסרי</li>
                                    <li>יש להעלות תמונות באיכות סבירה ורלוונטיות לעסק</li>
                                    <li>בעל העסק אחראי לעדכן את המידע במידת הצורך</li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="font-bold text-lg mb-2">זכויות האתר:</h3>
                                <ul className="list-disc list-inside space-y-2 mr-4">
                                    <li>האתר רשאי לדחות או להסיר פרסומים ללא נימוק</li>
                                    <li>האתר רשאי לערוך או לשנות תוכן לצורך התאמה לתקנון</li>
                                    <li>האתר רשאי להשהות או להפסיק פרסום עסק ללא הודעה מוקדמת</li>
                                </ul>
                            </div>
                        </CardContent>
                    </Card>

                    {/* המלצות וביקורות */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <CheckCircle className="w-6 h-6" />
                                המלצות וביקורות
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-gray-700 leading-relaxed">
                            <ul className="list-disc list-inside space-y-2 mr-4">
                                <li>המלצות חייבות להיות אמיתיות ולהתבסס על חוויה אמיתית</li>
                                <li>אסור לכתוב המלצות מזויפות או בתמורה</li>
                                <li>כל המלצה חייבת לעבור אישור מנהל האתר ובעל העסק</li>
                                <li>האתר רשאי להסיר המלצות שאינן עומדות בתנאים</li>
                                <li>יש לכתוב בשפה נאותה ולהימנע מלשון הרע</li>
                            </ul>
                        </CardContent>
                    </Card>

                    {/* קניין רוחני */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <Scale className="w-6 h-6" />
                                קניין רוחני
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-gray-700 leading-relaxed">
                            <ul className="list-disc list-inside space-y-2 mr-4">
                                <li>כל התוכן באתר (עיצוב, קוד, טקסטים) הינו רכוש האתר</li>
                                <li>אסור להעתיק, לשכפל או להפיץ תוכן מהאתר ללא אישור בכתב</li>
                                <li>בעלי עסקים שומרים על זכויות הקניין הרוחני של התמונות והתכנים שלהם</li>
                                <li>בפרסום עסק, אתה מעניק לנו רישיון להשתמש בתוכן לצורך הצגתו באתר</li>
                            </ul>
                        </CardContent>
                    </Card>

                    {/* אחריות והגבלת אחריות */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <XCircle className="w-6 h-6" />
                                הגבלת אחריות
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-gray-700 leading-relaxed">
                            <div>
                                <h3 className="font-bold text-lg mb-2">האתר אינו אחראי ל:</h3>
                                <ul className="list-disc list-inside space-y-2 mr-4">
                                    <li>דיוק או שלמות המידע המופיע באתר</li>
                                    <li>איכות המוצרים או השירותים של העסקים המפורסמים</li>
                                    <li>תוכן שמפרסמים משתמשים או בעלי עסקים</li>
                                    <li>נזקים ישירים או עקיפים כתוצאה משימוש באתר</li>
                                    <li>הפסקות או תקלות בפעילות האתר</li>
                                </ul>
                            </div>

                            <p className="font-semibold">
                                השימוש באתר הינו על אחריותך הבלעדית. האתר מוצג "כמו שהוא" ללא אחריות מכל סוג.
                            </p>
                        </CardContent>
                    </Card>

                    {/* שינויים בתקנון */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <AlertCircle className="w-6 h-6" />
                                שינויים בתקנון
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-gray-700 leading-relaxed">
                            <p>
                                אנו שומרים את הזכות לעדכן תקנון זה מעת לעת. שינויים מהותיים יפורסמו באתר והמשך השימוש באתר לאחר השינויים 
                                מהווה הסכמה לתקנון המעודכן.
                            </p>
                            <p className="text-sm text-gray-600">
                                מומלץ לבדוק תקנון זה מעת לעת כדי להישאר מעודכן בשינויים.
                            </p>
                        </CardContent>
                    </Card>

                    {/* סמכות שיפוט */}
                    <Card className="card-modern">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl text-purple-700">
                                <Scale className="w-6 h-6" />
                                סמכות שיפוט
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-gray-700 leading-relaxed">
                            <p>
                                תקנון זה כפוף לדיני מדינת ישראל. כל מחלוקת הנובעת משימוש באתר תידון בבתי המשפט המוסמכים בישראל.
                            </p>
                        </CardContent>
                    </Card>

                    {/* יצירת קשר */}
                    <Card className="card-modern bg-gradient-to-r from-purple-50 to-purple-100">
                        <CardContent className="text-center py-8">
                            <h3 className="text-2xl font-bold text-purple-800 mb-4">שאלות לגבי התקנון?</h3>
                            <p className="text-gray-700 mb-6">
                                אם יש לך שאלות או הבהרות לגבי תקנון האתר, אנא פנה אלינו דרך <a href="/Contact" className="text-purple-600 hover:text-purple-700 underline font-semibold">עמוד יצירת הקשר</a>.
                            </p>
                            <p className="text-sm text-gray-600">
                                אנו נענה לפניותיך בהקדם האפשרי
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}