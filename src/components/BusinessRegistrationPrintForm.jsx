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
                <div className="bg-purple-50 border-2 border-purple-300 rounded-lg p-3 mb-4">
                    <h2 className="text-lg font-bold text-purple-900 mb-2">מה זה "פרסום המונים"?</h2>
                    <p className="text-gray-700 text-sm mb-2">
                        <strong>פרסום המונים</strong> הוא אתר ייחודי לפרסום עסקים למגזר החרדי.
                    </p>
                    <div className="space-y-1 text-gray-700 text-xs">
                        <p>✅ <strong>כל עסק מפרסם עסק אחר</strong> - שולח מייל פרסומי ל-7 אנשים</p>
                        <p>✅ <strong>מקבל בתמורה חשיפה</strong> - העסק שלך מתפרסם באתר למשך חודש</p>
                        <p>✅ <strong>בונים מוניטין</strong> - לקוחות ממליצים ומשתפים המלצות</p>
                    </div>
                </div>

                <h2 className="text-2xl font-bold text-gray-800 mb-3 text-center">טופס רישום עסק - שלב 1</h2>

                {/* Section 1: Owner Email */}
                <div className="mb-3 p-3 bg-purple-50 rounded-lg border border-purple-300">
                    <h3 className="text-sm font-bold text-purple-900 mb-2">מייל בעל העסק <span className="text-red-600">*</span></h3>
                    <div className="border-b-2 border-gray-400 pb-1 min-h-[25px]"></div>
                </div>

                {/* Section 2: Basic Business Details */}
                <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-300">
                    <h3 className="text-sm font-bold text-gray-800 mb-2">פרטי העסק</h3>
                    <div className="space-y-2">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">שם העסק <span className="text-red-600">*</span></label>
                            <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">תיאור קצר <span className="text-red-600">*</span></label>
                            <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        </div>
                    </div>
                </div>

                {/* Section 3: Locations */}
                <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-300">
                    <h3 className="text-sm font-bold text-gray-800 mb-2">מיקומים</h3>
                    <div className="grid grid-cols-4 gap-2">
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                    </div>
                </div>

                {/* Section 4: Addresses */}
                <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-300">
                    <h3 className="text-sm font-bold text-gray-800 mb-2">כתובות העסק</h3>
                    <div className="space-y-2">
                        {[1, 2].map((num) => (
                            <div key={num} className="grid grid-cols-3 gap-2 text-xs">
                                <div className="border-b border-gray-400 pb-1 min-h-[18px]"></div>
                                <div className="border-b border-gray-400 pb-1 min-h-[18px]"></div>
                                <div className="border-b border-gray-400 pb-1 min-h-[18px]"></div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Section 5: Categories */}
                <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-300">
                    <h3 className="text-sm font-bold text-gray-800 mb-2">קטגוריות</h3>
                    <div className="grid grid-cols-4 gap-2">
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                    </div>
                </div>

                {/* Section 6: Contact Details */}
                <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-300">
                    <h3 className="text-sm font-bold text-gray-800 mb-2">פרטי התקשרות</h3>
                    <div className="space-y-2">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">טלפון 1 (+ סמן אם יש WhatsApp)</label>
                            <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">טלפון 2 (+ סמן אם יש WhatsApp)</label>
                            <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">אתר אינטרנט</label>
                            <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                        </div>
                        <div className="flex items-center gap-2 pt-2">
                            <div className="w-4 h-4 border border-gray-400 rounded"></div>
                            <label className="text-xs text-gray-700">מעוניין לקבל פניות דרך האתר</label>
                        </div>
                    </div>
                </div>

                {/* Section 7: Referral Source */}
                <div className="mb-3 p-3 bg-green-50 rounded-lg border border-green-300">
                    <h3 className="text-sm font-bold text-green-900 mb-2">מקור הגעה</h3>
                    <div className="border-b border-gray-400 pb-1 min-h-[20px]"></div>
                </div>

                {/* Footer */}
                <div className="mt-4 pt-3 border-t border-gray-300 text-center">
                    <p className="text-xs text-gray-500">תודה על הרישום! נזין את הפרטים למערכת ונעדכן אותך</p>
                    <div className="mt-2">
                        <p className="text-purple-600 font-bold text-sm">פרסום המונים</p>
                        <p className="text-gray-500 text-xs">info@pirsum-hamonim.com</p>
                    </div>
                </div>
            </div>
        </div>
    );
}