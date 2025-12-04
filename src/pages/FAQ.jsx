import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, Rocket, Mail, TrendingUp, Building, Calendar, Users, Shield, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const FAQItem = ({ question, answer, icon: Icon, isOpen, onToggle }) => {
    return (
        <Card className={`card-modern transition-all duration-300 ${isOpen ? 'ring-2 ring-purple-300' : ''}`}>
            <div 
                className="p-5 cursor-pointer flex items-center justify-between gap-4"
                onClick={onToggle}
            >
                <div className="flex items-center gap-3 flex-1">
                    {Icon && <Icon className="w-6 h-6 text-purple-600 flex-shrink-0" />}
                    <h3 className="font-bold text-lg text-gray-800">{question}</h3>
                </div>
                <div className="bg-purple-100 p-2 rounded-full">
                    {isOpen ? <ChevronUp className="w-5 h-5 text-purple-600" /> : <ChevronDown className="w-5 h-5 text-purple-600" />}
                </div>
            </div>
            {isOpen && (
                <CardContent className="pt-0 pb-5 px-5">
                    <div className="border-t pt-4 text-gray-700 leading-relaxed whitespace-pre-line">
                        {answer}
                    </div>
                </CardContent>
            )}
        </Card>
    );
};

export default function FAQPage() {
    const [openItems, setOpenItems] = useState({});

    const toggleItem = (index) => {
        setOpenItems(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    const faqData = [
        {
            category: "מידע כללי",
            items: [
                {
                    icon: Rocket,
                    question: "מה זה 'פרסום המונים'?",
                    answer: `"פרסום המונים" היא פלטפורמה ייחודית לעסקים חרדיים שמאפשרת לבעלי עסקים לקדם אחד את השני.

הרעיון פשוט: כל בעל עסק שולח פרסום ל-7 אנשי קשר בחודש, ובתמורה העסק שלו מופיע באתר ומקבל חשיפה לקהל רחב.

זהו מודל של "תן וקח" - ככל שיותר בעלי עסקים משתתפים, כך כולם נהנים מחשיפה גדולה יותר.`
                },
                {
                    icon: Building,
                    question: "למי מיועד האתר?",
                    answer: `האתר מיועד לשני סוגי משתמשים:

🏪 בעלי עסקים חרדיים - שרוצים לפרסם את העסק שלהם ולקבל חשיפה
👥 צרכנים - שמחפשים עסקים ונותני שירות מהציבור החרדי

כל סוג של עסק יכול להצטרף: חנויות, נותני שירות, בעלי מקצוע, יועצים, מלמדים ועוד.`
                },
                {
                    icon: Star,
                    question: "כמה עולה להשתתף?",
                    answer: `100 העסקים הראשונים מקבלים 3 חודשים חינם לחלוטין!

לאחר מכן, העלות היא רק 13 ₪ לחודש - מחיר סמלי שמאפשר לכל עסק להשתתף.

חשוב לציין: גם אחרי תקופת החינם, עדיין צריך לשלוח 7 מיילים בחודש כדי להישאר פעיל באתר.`
                }
            ]
        },
        {
            category: "איך זה עובד",
            items: [
                {
                    icon: Mail,
                    question: "מה זה '7 מיילים בחודש'?",
                    answer: `כדי שהעסק שלך יהיה פעיל באתר, עליך לשלוח מייל פרסומי ל-7 כתובות מייל שונות בכל חודש.

המייל נשלח אוטומטית דרך המערכת ומכיל:
• מידע על העסק שלך
• קישור לצפייה בעסק באתר
• הסבר קצר על "פרסום המונים"

אתה רק צריך להזין את כתובות המייל - המערכת עושה את השאר!`
                },
                {
                    icon: Calendar,
                    question: "מה קורה אם לא אשלח 7 מיילים?",
                    answer: `חודש הפרסום שלך נמשך 30 יום מתאריך השליחה הראשונה.

אם לא תשלח 7 מיילים חדשים לפני סוף החודש:
• תקבל התראה 3 ימים לפני סיום התקופה
• לאחר סיום התקופה, העסק יוסר מהאתר
• תוכל תמיד לחזור ולהפעיל את העסק על ידי שליחת 7 מיילים חדשים

💡 טיפ: שלח מיילים מוקדם בחודש כדי להימנע מלחץ של הרגע האחרון!`
                },
                {
                    icon: Shield,
                    question: "האם אפשר לשלוח לאותם אנשים כל חודש?",
                    answer: `לא, יש הגבלה של 3 חודשים.

לא ניתן לשלוח לאותה כתובת מייל יותר מפעם אחת ב-3 חודשים. המערכת בודקת אוטומטית ומונעת שליחה כפולה.

הסיבה: אנחנו רוצים להבטיח שכל נמען מקבל תוכן רלוונטי ולא ספאם.

💡 טיפ: בנה רשימה של אנשי קשר שונים - משפחה, חברים, קולגות, לקוחות - כך תמיד יהיו לך כתובות חדשות.`
                },
                {
                    icon: Users,
                    question: "מה זה 'נמענים שמורים לחודש הבא'?",
                    answer: `אם שלחת יותר מ-7 מיילים בחודש, יש לך שתי אפשרויות לגבי הנמענים הנוספים:

1️⃣ שמירה לחודש הבא - הנמענים הנוספים ייחשבו כזיכוי לחודש הבא, כך שתצטרך לשלוח פחות מיילים חדשים.

2️⃣ שימוש לקידום - הנמענים הנוספים ישמשו לקידום העסק שלך (דירוג גבוה יותר באתר).

⚠️ שים לב: לאחר שבחרת, לא ניתן לשנות את ההחלטה.`
                }
            ]
        },
        {
            category: "קידום ודירוג",
            items: [
                {
                    icon: TrendingUp,
                    question: "איך הדירוג באתר עובד?",
                    answer: `העסקים מדורגים לפי מספר הנמענים הכולל שנשלח אליהם פרסום.

ככל שבעל העסק שלח יותר מיילים (לאורך כל תקופת הפעילות), העסק שלו יופיע גבוה יותר ברשימה.

זה יוצר תמריץ לפעילות מתמשכת - ככל שאתה פעיל יותר, כך אתה מקבל יותר חשיפה!

💡 טיפ: שלח יותר מ-7 מיילים בחודש ובחר להשתמש בהם לקידום כדי לעלות בדירוג.`
                },
                {
                    icon: Star,
                    question: "מה הסימונים שמופיעים על כרטיס העסק?",
                    answer: `על כל כרטיס עסק מופיעים שני סימונים:

👁️ מספר הצפיות - כמה אנשים לחצו לצפות בפרטי העסק

📈 מספר הנמענים - כמה מיילים בעל העסק שלח סה"כ (משפיע על הדירוג)

הסימונים עוזרים למבקרים להבין איזה עסקים פופולריים ופעילים.`
                }
            ]
        },
        {
            category: "ניהול העסק",
            items: [
                {
                    icon: Building,
                    question: "אילו פרטים אני יכול להציג על העסק שלי?",
                    answer: `תוכל להציג מגוון רחב של פרטים:

📝 מידע בסיסי:
• שם העסק
• תיאור קצר (מוצג בכרטיס)
• תיאור מפורט עם עיצוב טקסט עשיר

📍 מיקום:
• אזורים גיאוגרפיים (מרכז, צפון, דרום וכו')
• ערים ספציפיות
• כתובות פיזיות מלאות

🏷️ קטגוריות:
• בחירה מרשימת קטגוריות קיימות
• אפשרות להוסיף קטגוריה חדשה

📸 תמונות:
• העלאת מספר תמונות
• התמונה הראשונה היא הראשית

📞 פרטי התקשרות:
• מספרי טלפון
• אתר אינטרנט
• אפשרות לקבלת פניות דרך האתר`
                },
                {
                    icon: Shield,
                    question: "האם הפרטים שלי מאובטחים?",
                    answer: `כן, הפרטיות שלך מוגנת:

🔒 כתובות המייל של הנמענים:
• נשמרות באופן מוצפן
• לא גלויות לאף אחד
• משמשות רק למניעת שליחה כפולה

📧 המייל האישי שלך:
• לא מוצג באתר
• אם בחרת לקבל פניות, הן נשלחות דרך המערכת
• המבקרים לא רואים את הכתובת שלך

✅ כל עסק חדש עובר אישור מנהל לפני פרסום.`
                },
                {
                    icon: HelpCircle,
                    question: "מה קורה אם אני רוצה לערוך את פרטי העסק?",
                    answer: `אם העסק שלך כבר מאושר ופעיל:
• תוכל לערוך את הפרטים בכל עת
• השינויים יישלחו לאישור המנהל
• בזמן ההמתנה, העסק ימשיך להופיע עם הפרטים הקודמים
• לאחר האישור, הפרטים החדשים יעודכנו

אם העסק עדיין בשלב הטיוטה (לפני אישור):
• תוכל לערוך את הפרטים חופשי
• השינויים יישמרו מיד`
                }
            ]
        },
        {
            category: "רישום עסק חדש",
            items: [
                {
                    icon: Rocket,
                    question: "איך אני מתחיל לפרסם את העסק שלי?",
                    answer: `התהליך פשוט ומהיר:

1️⃣ הרשמה - לחץ על "פרסם עסק" והתחבר למערכת

2️⃣ מילוי פרטים - הזן את פרטי העסק שלך (שם, תיאור, מיקום, תמונות וכו')

3️⃣ שליחת מיילים - הזן 7 כתובות מייל לשליחת הפרסום הראשוני

4️⃣ אישור - לאחר שהמיילים נשלחו, העסק יישלח לאישור המנהל

5️⃣ פרסום - לאחר האישור, העסק יופיע באתר!

💡 טיפ: תוכל למלא את הפרטים בהדרגה - המערכת שומרת את ההתקדמות שלך.`
                },
                {
                    icon: Mail,
                    question: "מה קורה אם כתובת מייל לא תקינה?",
                    answer: `המערכת בודקת כל כתובת מייל לפני השליחה:

✅ אם הכתובת תקינה - המייל נשלח ונספר כזיכוי

❌ אם הכתובת לא תקינה - תקבל הודעה ותצטרך להזין כתובת אחרת

המערכת משתמשת בשירות אימות מיילים מתקדם כדי לוודא שהמיילים באמת מגיעים ליעד.

💡 טיפ: ודא שהכתובות שאתה מזין נכונות ופעילות.`
                }
            ]
        }
    ];

    let globalIndex = 0;

    return (
        <div className="container mx-auto py-12">
            <div className="text-center mb-12">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full mb-6 shadow-lg">
                    <HelpCircle className="w-10 h-10 text-white" />
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800 mb-4">שאלות ותשובות</h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                    כל מה שצריך לדעת על "פרסום המונים" - איך זה עובד, איך מצטרפים, ואיך מקדמים את העסק שלכם
                </p>
            </div>

            <div className="space-y-10">
                {faqData.map((category, catIndex) => (
                    <div key={catIndex}>
                        <h2 className="text-2xl font-bold text-purple-700 mb-4 flex items-center gap-2">
                            <span className="bg-purple-100 text-purple-600 px-3 py-1 rounded-full text-lg">
                                {catIndex + 1}
                            </span>
                            {category.category}
                        </h2>
                        <div className="space-y-3">
                            {category.items.map((item, itemIndex) => {
                                const currentIndex = globalIndex++;
                                return (
                                    <FAQItem
                                        key={currentIndex}
                                        question={item.question}
                                        answer={item.answer}
                                        icon={item.icon}
                                        isOpen={openItems[currentIndex]}
                                        onToggle={() => toggleItem(currentIndex)}
                                    />
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-16 bg-gradient-to-r from-purple-100 to-blue-100 rounded-3xl p-8 text-center border-2 border-purple-200">
                <h3 className="text-2xl font-bold text-gray-800 mb-3">יש לך שאלה נוספת?</h3>
                <p className="text-gray-700 mb-6">אנחנו כאן לעזור! צור איתנו קשר ונשמח לענות על כל שאלה.</p>
                <a 
                    href="/Contact" 
                    className="inline-block bg-gradient-to-r from-purple-500 to-purple-600 text-white px-8 py-3 rounded-xl font-bold hover:shadow-lg transition-all duration-300"
                >
                    צור קשר
                </a>
            </div>
        </div>
    );
}