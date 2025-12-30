import React from 'react';
import { Rocket } from 'lucide-react';

export default function BusinessRegistrationPrintForm() {
    return (
        <div className="w-full bg-white" dir="rtl">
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
                        margin: 0.5cm;
                    }
                }
            `}</style>
            
            <div className="print-content max-w-4xl mx-auto p-2">
                {/* Header */}
                <div className="flex items-center justify-center gap-1 mb-1 pb-1 border-b border-purple-600">
                    <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-1 rounded">
                        <Rocket className="text-white w-4 h-4" />
                    </div>
                    <div className="text-center">
                        <h1 className="text-base font-bold text-purple-700">פרסום המונים</h1>
                        <p className="text-[9px] text-gray-600">לעסקים חרדיים</p>
                    </div>
                </div>

                {/* Explanation */}
                <div className="bg-purple-50 border border-purple-300 rounded p-1 mb-1">
                    <h2 className="text-xs font-bold text-purple-900">מה זה "פרסום המונים"?</h2>
                    <p className="text-[9px] text-gray-700"><strong>פרסום המונים</strong> - אתר לפרסום עסקים חרדיים.</p>
                    <div className="text-[8px] text-gray-700">
                        <p>✅ כל עסק מפרסם עסק אחר (7 אנשים) ✅ מקבל חשיפה באתר ✅ בונים מוניטין</p>
                    </div>
                </div>

                <h2 className="text-sm font-bold text-gray-800 mb-1 text-center">טופס רישום עסק</h2>

                {/* Owner Email */}
                <div className="mb-1 p-1 bg-purple-50 rounded border border-purple-300">
                    <h3 className="text-[9px] font-bold text-purple-900">מייל בעל העסק *</h3>
                    <div className="border-b border-gray-400 min-h-[12px]"></div>
                </div>

                {/* Business Details */}
                <div className="mb-1 p-1 bg-gray-50 rounded border border-gray-300">
                    <h3 className="text-[9px] font-bold text-gray-800">פרטי העסק</h3>
                    <div className="space-y-0.5">
                        <div>
                            <label className="text-[8px] font-semibold text-gray-700">שם העסק *</label>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                        <div>
                            <label className="text-[8px] font-semibold text-gray-700">תיאור קצר *</label>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                    </div>
                </div>

                {/* Locations */}
                <div className="mb-1 p-1 bg-gray-50 rounded border border-gray-300">
                    <h3 className="text-[9px] font-bold text-gray-800">מיקומים</h3>
                    <div className="grid grid-cols-4 gap-0.5">
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                    </div>
                </div>

                {/* Addresses */}
                <div className="mb-1 p-1 bg-gray-50 rounded border border-gray-300">
                    <h3 className="text-[9px] font-bold text-gray-800">כתובות (עיר, רחוב, מספר)</h3>
                    <div className="space-y-0.5">
                        <div className="grid grid-cols-3 gap-0.5">
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                        <div className="grid grid-cols-3 gap-0.5">
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                    </div>
                </div>

                {/* Categories */}
                <div className="mb-1 p-1 bg-gray-50 rounded border border-gray-300">
                    <h3 className="text-[9px] font-bold text-gray-800">קטגוריות</h3>
                    <div className="grid grid-cols-4 gap-0.5">
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                        <div className="border-b border-gray-400 min-h-[12px]"></div>
                    </div>
                </div>

                {/* Contact Details */}
                <div className="mb-1 p-1 bg-gray-50 rounded border border-gray-300">
                    <h3 className="text-[9px] font-bold text-gray-800">פרטי התקשרות</h3>
                    <div className="space-y-0.5">
                        <div>
                            <label className="text-[8px] font-semibold text-gray-700">טלפון 1</label>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                        <div>
                            <label className="text-[8px] font-semibold text-gray-700">טלפון 2</label>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                        <div>
                            <label className="text-[8px] font-semibold text-gray-700">אתר אינטרנט</label>
                            <div className="border-b border-gray-400 min-h-[12px]"></div>
                        </div>
                        <div className="flex items-center gap-1">
                            <div className="w-2.5 h-2.5 border border-gray-400"></div>
                            <label className="text-[8px] text-gray-700">מעוניין לקבל פניות דרך האתר</label>
                        </div>
                    </div>
                </div>

                {/* Referral Source */}
                <div className="mb-1 p-1 bg-green-50 rounded border border-green-300">
                    <h3 className="text-[9px] font-bold text-green-900">מקור הגעה (איך שמעת עלינו?)</h3>
                    <div className="border-b border-gray-400 min-h-[12px]"></div>
                </div>

                {/* Footer */}
                <div className="mt-1 pt-1 border-t border-gray-300 text-center">
                    <p className="text-[8px] text-gray-500">תודה על הרישום! נזין את הפרטים למערכת</p>
                    <div className="mt-0.5">
                        <p className="text-purple-600 font-bold text-[9px]">פרסום המונים</p>
                        <p className="text-gray-500 text-[8px]">info@pirsum-hamonim.com</p>
                    </div>
                </div>
            </div>
        </div>
    );
}