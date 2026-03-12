import React from 'react';
import { Button } from '@/components/ui/button';
import { Check, Lock, Mail, Zap, ArrowRight } from 'lucide-react';

export default function PlanSelectionStep({ onSelectPlan, onBack }) {
    return (
        <div className="py-6" dir="rtl">
            <div className="text-center mb-8">
                <h2 className="text-2xl font-black text-slate-900 mb-2">בחר את מסלול הפרסום שלך</h2>
                <p className="text-slate-500">שני מסלולים שונים - בחר את המתאים לך ביותר</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">

                {/* מסלול קהילתי - ימין */}
                <div className="relative border-2 border-teal-400 rounded-2xl p-6 bg-gradient-to-br from-teal-50 to-white shadow-lg">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-teal-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                            ✨ מומלץ
                        </span>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <div className="bg-teal-100 p-2 rounded-lg">
                            <Mail className="w-5 h-5 text-teal-600" />
                        </div>
                        <h3 className="text-lg font-black text-teal-900">מסלול קהילתי</h3>
                    </div>

                    <p className="text-sm text-slate-600 mb-3 leading-relaxed">
                        הרעיון פשוט: אתה מכניס כתובות מייל של אנשים שאתה מכיר — חברים, משפחה, קולגות — ומערכת האתר שולחת בשמך מייל מקצועי ומעוצב לכל אחד מהם. בשלב הבא תוכל לראות תצוגה מקדימה של המייל לפני שישלח. כל חודש נדרשת לשלוח לפחות 7 מיילים כדי שהעסק ימשיך להופיע.
                    </p>

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                        <p className="text-xs font-bold text-amber-800 mb-1">🎁 200 העסקים הראשונים</p>
                        <p className="text-xs text-amber-700">
                            ההצטרפות חינם למשך <strong>2 חודשים</strong> — ללא התחייבות להמשיך!
                        </p>
                    </div>

                    <div className="space-y-2 mb-5">
                        {['שליחת לפחות 7 מיילים בחודש', 'המיילים נשלחים דרך מערכת האתר', 'תצוגה מקדימה לפני שליחה'].map(f => (
                            <div key={f} className="flex items-center gap-2 text-sm text-teal-800">
                                <Check className="w-4 h-4 text-teal-500 flex-shrink-0" />
                                <span>{f}</span>
                            </div>
                        ))}
                    </div>

                    <div className="border-t border-teal-100 pt-4 mb-5">
                        <div className="flex items-baseline gap-1 mb-1">
                            <span className="text-2xl font-black text-teal-700">חינם</span>
                            <span className="text-teal-600 text-sm">לחודשיים הראשונים</span>
                        </div>
                        <div className="text-sm text-slate-500">
                            לאחר מכן: <strong className="text-slate-700">19 ₪/חודש</strong> או{' '}
                            <strong className="text-slate-700">228 ₪ לשנה</strong>
                            <span className="line-through text-slate-300 mr-1">במקום 558 ₪</span>
                        </div>
                    </div>

                    <Button
                        onClick={() => onSelectPlan('community')}
                        className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl h-11 font-bold text-base"
                    >
                        בחר מסלול זה
                        <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
                    </Button>
                </div>

                {/* מסלול פרמיום - שמאל */}
                <div className="relative border-2 border-slate-200 rounded-2xl p-6 bg-white opacity-70 select-none">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-slate-600 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                            <Lock className="w-3 h-3" /> בקרוב
                        </span>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <div className="bg-slate-100 p-2 rounded-lg">
                            <Zap className="w-5 h-5 text-slate-600" />
                        </div>
                        <h3 className="text-lg font-black text-slate-700">מסלול פרמיום</h3>
                    </div>

                    <p className="text-sm text-slate-500 mb-5">
                        פרסום עסק ישיר ומהיר — ללא צורך בשליחת מיילים. העסק שלך יופיע באתר מיד לאחר אישור.
                    </p>

                    <div className="space-y-2 mb-6">
                        {['ללא צורך בשליחת מיילים', 'אישור מהיר', 'פרסום ישיר ופשוט'].map(f => (
                            <div key={f} className="flex items-center gap-2 text-sm text-slate-500">
                                <Check className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                <span>{f}</span>
                            </div>
                        ))}
                    </div>

                    <div className="border-t border-slate-100 pt-4 mb-5">
                        <div className="flex items-baseline gap-1 mb-1">
                            <span className="text-3xl font-black text-slate-700">34</span>
                            <span className="text-slate-500">₪/חודש</span>
                        </div>
                        <div className="text-sm text-slate-400">
                            או <strong className="text-slate-600">340 ₪ לשנה</strong>
                            <span className="line-through text-slate-300 mr-1">במקום 739 ₪</span>
                        </div>
                    </div>

                    <Button disabled className="w-full bg-slate-200 text-slate-400 cursor-not-allowed rounded-xl h-11">
                        <Lock className="w-4 h-4 ml-2" />
                        בקרוב...
                    </Button>
                </div>

                {/* מסלול 2 - קהילתי */}
                <div className="relative border-2 border-teal-400 rounded-2xl p-6 bg-gradient-to-br from-teal-50 to-white shadow-lg">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-teal-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                            ✨ מומלץ
                        </span>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <div className="bg-teal-100 p-2 rounded-lg">
                            <Mail className="w-5 h-5 text-teal-600" />
                        </div>
                        <h3 className="text-lg font-black text-teal-900">מסלול קהילתי</h3>
                    </div>

                    <p className="text-sm text-slate-600 mb-3 leading-relaxed">
                        הרעיון פשוט וחכם: במקום לשלם על פרסום, אתה מפנה את העסק שלך לאנשים שאתה מכיר — חברים, משפחה, קולגות — ומבקש מהם להעביר את המייל הלאה. כך העסק שלך מגיע לקהל רחב בכוח המלצה אישית. כל חודש נדרשת לשלוח לפחות 7 מיילים כדי שהעסק ימשיך להופיע.
                    </p>

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                        <p className="text-xs font-bold text-amber-800 mb-1">🎁 200 העסקים הראשונים</p>
                        <p className="text-xs text-amber-700">
                            ההצטרפות חינם למשך <strong>2 חודשים</strong> — ללא התחייבות להמשיך!
                        </p>
                    </div>

                    <div className="space-y-2 mb-5">
                        {['שליחת לפחות 7 מיילים בחודש', 'פרסום בכוח הקהילה', 'אמינות גבוהה דרך המלצות אישיות'].map(f => (
                            <div key={f} className="flex items-center gap-2 text-sm text-teal-800">
                                <Check className="w-4 h-4 text-teal-500 flex-shrink-0" />
                                <span>{f}</span>
                            </div>
                        ))}
                    </div>

                    <div className="border-t border-teal-100 pt-4 mb-5">
                        <div className="flex items-baseline gap-1 mb-1">
                            <span className="text-2xl font-black text-teal-700">חינם</span>
                            <span className="text-teal-600 text-sm">לחודשיים הראשונים</span>
                        </div>
                        <div className="text-sm text-slate-500">
                            לאחר מכן: <strong className="text-slate-700">19 ₪/חודש</strong> או{' '}
                            <strong className="text-slate-700">228 ₪ לשנה</strong>
                            <span className="line-through text-slate-300 mr-1">במקום 558 ₪</span>
                        </div>
                    </div>

                    <Button
                        onClick={() => onSelectPlan('community')}
                        className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl h-11 font-bold text-base"
                    >
                        בחר מסלול זה
                        <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
                    </Button>
                </div>
            </div>

            <div className="text-center mt-6">
                <Button variant="ghost" onClick={onBack} className="text-slate-400 hover:text-slate-600 text-sm">
                    <ArrowRight className="w-4 h-4 ml-1" />
                    חזור לעריכת פרטי העסק
                </Button>
            </div>
        </div>
    );
}