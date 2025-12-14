import React from 'react';
import { createPageUrl } from '@/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Rocket, Lightbulb, Users, Zap, Award, Mail, Star } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="container mx-auto py-12 space-y-16" dir="rtl">
            <div className="text-center max-w-3xl mx-auto">
                <Rocket className="mx-auto h-20 w-20 text-purple-600 mb-6" />
                <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 mb-4">
                    אודות "פרסום המונים"
                </h1>
                <p className="mt-4 text-xl md:text-2xl text-gray-600 leading-relaxed">
                    מפרסמים ומתפרסמים - כוחה של קהילה בצמיחה.
                </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-6">
                    <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                            <Lightbulb className="h-7 w-7 text-yellow-500" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-gray-800">הרעיון מאחורי המיזם</h3>
                            <p className="mt-2 text-lg text-gray-600 leading-relaxed">
                                אחת הבעיות הגדולות ביותר של עסק מתחיל (ולא רק) היא <strong>הפרסום</strong>. הגעה לקהל לקוחות חדש דורשת בדרך כלל השקעה כספית גדולה, שלעיתים קרובות אינה זמינה או שקשה להצדיק אותה בתחילת הדרך. מיזם "פרסום המונים" בא לתת מענה לבעיה זו.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                            <Users className="h-7 w-7 text-green-500" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-gray-800">איך זה עובד?</h3>
                            <p className="mt-2 text-lg text-gray-600 leading-relaxed">
                                העיקרון פשוט: כל עסק שמצטרף לקהילה שלנו הופך לשותף פעיל בפרסום. בתמורה לחשיפה ופרסום באתר, כל מה שנדרש הוא <strong>לשלוח פעם בחודש מייל פרסומי על המיזם לשבעה אנשי קשר</strong>. כך, כל אחד עוזר לפרסם את כולם.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                            <Mail className="h-7 w-7 text-blue-500" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-gray-800">שני סוגי מיילים</h3>
                            <p className="mt-2 text-lg text-gray-600 leading-relaxed">
                                יש לבעל העסק אפשרות לבחור בין שני סוגי מיילים: <strong>מייל פרסומי</strong> - המציג את העסק לאנשי קשר חדשים, או <strong>בקשת המלצה</strong> - שנשלח ללקוחות קיימים ומבקש מהם להמליץ על העסק באתר. שתי האפשרויות מסייעות לעסק לצמוח ולהשיג חשיפה.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                            <Star className="h-7 w-7 text-purple-500" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-gray-800">בניית מוניטין דרך המלצות</h3>
                            <p className="mt-2 text-lg text-gray-600 leading-relaxed">
                                המלצות מלקוחות הן אחד הכלים החשובים ביותר לבניית אמון. בעלי עסקים יכולים לבקש מלקוחות מרוצים להמליץ עליהם באתר, וההמלצות מאושרות על ידי בעל העסק ומנהל האתר. כך, כל עסק בונה מוניטין אמיתי המבוסס על חוויות אמתיות של לקוחות.
                            </p>
                        </div>
                    </div>
                </div>
                 <div className="bg-gradient-to-br from-purple-500 to-purple-700 p-8 rounded-3xl text-white shadow-2xl">
                    <Zap className="h-12 w-12 mb-4" />
                    <h3 className="text-3xl font-bold mb-4">הכוח של הקהילה</h3>
                    <p className="text-lg text-justify opacity-90 leading-relaxed">ככל שיצטרפו יותר עסקים, מעגל החשיפה יגדל, ויותר צרכנים ולקוחות פוטנציאליים ייחשפו למיזם - ולעסקים המופלאים שבו. זוהי דרך יעילה, זולה וקהילתית להגדיל את החשיפה של העסק שלך ולהיות חלק ממשהו גדול יותר.

          </p>
                </div>
            </div>
            
             <div className="text-center pt-12">
                <Award className="mx-auto h-16 w-16 text-purple-600 mb-6" />
                <h2 className="text-4xl font-extrabold text-gray-900">מוכנים להצטרף?</h2>
                <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-600">
                    הצטרפו היום והתחילו לצמוח יחד איתנו.
                </p>
                <a href={createPageUrl("Dashboard")}>
                    <button className="btn-primary mt-8 px-10 py-4 text-xl">
                        פרסם את העסק שלך עכשיו
                    </button>
                </a>
            </div>
        </div>);

}