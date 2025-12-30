import React from 'react';
import { Rocket } from 'lucide-react';

export default function BusinessRegistrationPrintForm() {
    return (
        <div className="w-full bg-white p-8" dir="rtl">
            <style>{`
                @media print {
                    body * {
                        visibility: hidden;
                    }
                    .print-content, .print-content * {
                        visibility: visible;
                    }
                    .print-content {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                    }
                    @page {
                        size: A4;
                        margin: 1cm;
                    }
                }
            `}</style>
            
            <div className="print-content max-w-4xl mx-auto">
                {/* Header with Logo */}
                <div className="flex items-center justify-center gap-4 mb-6 pb-6 border-b-2 border-purple-600">
                    <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-4 rounded-2xl">
                        <Rocket className="text-white w-10 h-10" />
                    </div>
                    <div className="text-center">
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
                            פרסום המונים
                        </h1>
                        <p className="text-lg text-gray-600 font-medium">לעסקים חרדיים - מפרסמים ומתפרסמים</p>
                    </div>
                </div>

                {/* Explanation Box */}
                <div className="bg-purple-50 border-2 border-purple-300 rounded-lg p-6 mb-8">
                    <h2 className="text-2xl font-bold text-purple-900 mb-3">מה זה "פרסום המונים"?</h2>
                    <p className="text-gray-700 leading-relaxed mb-3">
                        <strong>פרסום המונים</strong> הוא אתר ייחודי לפרסום עסקים למגזר החרדי, המבוסס על עקרון של "תן וקבל".
                    </p>
                    <div className="space-y-2 text-gray-700">
                        <p>✅ <strong>כל עסק מפרסם עסק אחר</strong> - שולח מייל פרסומי אחד ל-7 אנשים</p>
                        <p>✅ <strong>מקבל בתמורה חשיפה</strong> - העסק שלך מתפרסם באתר למשך חודש</p>
                        <p>✅ <strong>בונים מוניטין</strong> - לקוחות ממליצים ומשתפים המלצות</p>
                        <p>✅ <strong>קהילה חזקה</strong> - יחד אנחנו מחזקים את העסקים שלנו</p>
                    </div>
                </div>

                <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">טופס רישום עסק - שלב 1</h2>

                {/* Section 1: Owner Email */}
                <div className="mb-8 p-6 bg-purple-50 rounded-lg border-2 border-purple-300">
                    <h3 className="text-xl font-bold text-purple-900 mb-4">מייל בעל העסק</h3>
                    <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">כתובת מייל <span className="text-red-600">*</span></label>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <p className="text-xs text-gray-600 italic">💡 העסק יקושר לחשבון המשתמש עם המייל הזה</p>
                    </div>
                </div>

                {/* Section 2: Basic Business Details */}
                <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">פרטי העסק הבסיסיים</h3>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">שם העסק <span className="text-red-600">*</span></label>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">תיאור העסק (תיאור קצר) <span className="text-red-600">*</span></label>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[60px]"></div>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[60px] mt-2"></div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">מידע ותיאור מפורט של העסק (אופציונלי)</label>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[60px]"></div>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[60px] mt-2"></div>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[60px] mt-2"></div>
                        </div>
                    </div>
                </div>

                {/* Section 3: Locations */}
                <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">מיקומים</h3>
                    <p className="text-sm text-gray-600 mb-4">רשום את האזורים או הערים בהם העסק פועל</p>
                    
                    <div className="grid grid-cols-3 gap-4">
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                    </div>
                </div>

                {/* Section 4: Addresses */}
                <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">כתובות העסק</h3>
                    
                    <div className="space-y-4">
                        {[1, 2, 3].map((num) => (
                            <div key={num} className="border-2 border-gray-300 rounded-lg p-4 bg-white">
                                <p className="font-semibold text-gray-700 mb-3">כתובת {num}</p>
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">עיר</label>
                                        <div className="border-b-2 border-gray-400 pb-2 min-h-[30px]"></div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">רחוב</label>
                                        <div className="border-b-2 border-gray-400 pb-2 min-h-[30px]"></div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">מספר בית</label>
                                        <div className="border-b-2 border-gray-400 pb-2 min-h-[30px]"></div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Section 5: Categories */}
                <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">קטגוריות</h3>
                    <p className="text-sm text-gray-600 mb-4">רשום את תחומי הפעילות של העסק</p>
                    
                    <div className="grid grid-cols-3 gap-4">
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                    </div>
                </div>

                {/* Section 6: Contact Details */}
                <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">פרטי התקשרות</h3>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">מספרי טלפון</label>
                            <div className="space-y-2">
                                <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                                <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                                <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">כתובת אתר אינטרנט</label>
                            <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                        </div>

                        <div className="flex items-center gap-3 border-t-2 border-gray-300 pt-4">
                            <div className="w-6 h-6 border-2 border-gray-400 rounded"></div>
                            <label className="text-sm font-semibold text-gray-700">בעל העסק מעוניין לקבל פניות דרך האתר</label>
                        </div>
                    </div>
                </div>

                {/* Section 7: Images */}
                <div className="mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">תמונות העסק</h3>
                    <p className="text-sm text-gray-600 mb-4">ניתן לצרף תמונות מאוחר יותר במערכת</p>
                    <div className="text-center text-gray-500 italic py-4">יש להעלות תמונות דרך המערכת</div>
                </div>

                {/* Section 8: Referral Source */}
                <div className="mb-8 p-6 bg-green-50 rounded-lg border-2 border-green-300">
                    <h3 className="text-xl font-bold text-green-900 mb-4">מקור הגעה</h3>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">איך שמעת עלינו? / מי הפנה אותך?</label>
                    <div className="border-b-2 border-gray-400 pb-2 min-h-[40px]"></div>
                </div>

                {/* Footer */}
                <div className="mt-12 pt-6 border-t-2 border-gray-300 text-center">
                    <p className="text-gray-600 font-medium">תודה על הרישום!</p>
                    <p className="text-sm text-gray-500 mt-2">לאחר קבלת הטופס, נזין את הפרטים למערכת ונעדכן אותך</p>
                    <div className="mt-4">
                        <p className="text-purple-600 font-bold text-lg">פרסום המונים</p>
                        <p className="text-gray-500 text-sm">info@pirsum-hamonim.com</p>
                    </div>
                </div>
            </div>
        </div>
    );
}