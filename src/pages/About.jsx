import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Rocket, Users, Mail, Star, ArrowLeft, ShieldCheck, Zap, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            {/* Hero Section */}
            <section className="relative py-20 bg-slate-900 text-white overflow-hidden">
                <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                <div className="container mx-auto px-4 relative z-10 text-center">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="max-w-3xl mx-auto pt-10"
                    >
                        <h1 className="text-4xl md:text-6xl font-black mb-8 leading-tight relative inline-block">
                            פרסום המונים.
                            <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-teal-200">
                                הקהילה היא הכוח.
                            </span>
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ delay: 0.5, duration: 0.8 }}
                                className="absolute -bottom-4 right-0 h-2 bg-gradient-to-r from-teal-500 to-transparent rounded-full"
                            />
                        </h1>
                        <p className="text-xl text-slate-300 leading-relaxed mb-8 pt-4">
                            הפלטפורמה הראשונה שמאפשרת לבעלי עסקים למנף את הכוח הקהילתי לפרסום הדדי, חכם ואפקטיבי.
                        </p>
                    </motion.div>
                </div>
                
                {/* Decorative Bottom Curve */}
                <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#F8F9FA] rounded-t-[50%] scale-x-150 translate-y-8"></div>
            </section>

            {/* Main Content */}
            <section className="py-20">
                <div className="container mx-auto px-4">
                    
                    {/* The Idea */}
                    <div className="max-w-5xl mx-auto mb-20">
                        <div className="grid md:grid-cols-2 gap-12 items-center">
                            <div>
                                <h2 className="text-3xl font-black text-slate-900 mb-6 flex items-center gap-3">
                                    <Zap className="w-8 h-8 text-teal-600" />
                                    איך זה עובד?
                                </h2>
                                <div className="space-y-6 text-lg text-slate-600 leading-relaxed">
                                    <p>
                                        הרעיון פשוט: במקום לשלם סכומי עתק לפלטפורמות פרסום חיצוניות, אנחנו יוצרים רשת של עסקים שמקדמים אחד את השני — בתוך הקהילה, לקהילה.
                                    </p>
                                    <p>
                                        לפרסום יש שני מסלולים: <strong>מסלול חינמי</strong> — פרסום העסק באתר ללא עלות וללא שום חובה לשלוח מיילים. ו<strong>מסלול פרמיום בתשלום</strong> — מבטיח מיקום מועדף בעמוד הבית וחשיפה גבוהה יותר.
                                    </p>
                                    <p>
                                        רוצים להתבלט עוד יותר? אפשר לשלוח מיילים פרסומיים או בקשות המלצה מעוצבים דרך האתר — זה לא חובה, אבל כל שליחה <strong>משפרת את הדירוג ומיקום העסק</strong> בתוצאות האתר. בנוסף, ניתן לרכוש פרסום בבאנר בולט בעמוד הבית לחשיפה מקסימלית.
                                    </p>
                                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mt-6">
                                        <p className="font-bold text-slate-900 mb-2">🎁 חינמי באמת:</p>
                                        <p className="text-sm">מתפרסמים ללא עלות וללא התחייבות — ומי שרוצה יותר חשיפה, יכול לשלוח מיילים לקידום הדירוג או לשדרג לפרמיום.</p>
                                    </div>
                                </div>
                            </div>
                            <div className="relative">
                                <div className="absolute inset-0 bg-teal-600/5 rounded-3xl transform rotate-3"></div>
                                <div className="relative bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
                                    <div className="space-y-6">
                                        <div className="flex items-start gap-4">
                                            <div className="bg-teal-50 p-3 rounded-xl">
                                                <Mail className="w-6 h-6 text-teal-600" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900 text-lg">שליחת מיילים מעוצבים</h3>
                                                <p className="text-slate-500">שולחים מיילים פרסומיים או בקשות המלצה ללקוחות וחברים — הכל דרך מערכת האתר, בלחיצה אחת.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-4">
                                            <div className="bg-teal-50 p-3 rounded-xl">
                                                <Users className="w-6 h-6 text-teal-600" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900 text-lg">קבלת חשיפה</h3>
                                                <p className="text-slate-500">הפרסום חינמי ללא תנאים. שליחת מיילים היא אופציה להגביר חשיפה — כל שליחה משפרת את מיקום העסק בתוצאות האתר.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-4">
                                            <div className="bg-teal-50 p-3 rounded-xl">
                                                <Star className="w-6 h-6 text-teal-600" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900 text-lg">מוניטין וצמיחה</h3>
                                                <p className="text-slate-500">בניית אמינות וצמיחה עסקית אורגנית.</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Features Grid */}
                    <div className="grid md:grid-cols-3 gap-8 mb-20">
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
                                <ShieldCheck className="w-7 h-7 text-blue-600" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">אמינות מעל הכל</h3>
                            <p className="text-slate-500 leading-relaxed">
                                אנחנו מאמינים בהמלצות אמיתיות. כל עסק וכל המלצה נבדקים בקפידה כדי להבטיח את האיכות הגבוהה ביותר.
                            </p>
                        </div>
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                            <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center mb-6">
                                <Heart className="w-7 h-7 text-purple-600" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">כוח הקהילה</h3>
                            <p className="text-slate-500 leading-relaxed">
                                ככל שיותר עסקים מצטרפים, כך החשיפה של כולם גדלה. זהו כדור שלג חיובי שמיטיב עם כולם.
                            </p>
                        </div>
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                            <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center mb-6">
                                <Star className="w-7 h-7 text-amber-600" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">דירוג ואיכות</h3>
                            <p className="text-slate-500 leading-relaxed">
                                עסקים פעילים שמקבלים המלצות טובות זוכים לדירוג גבוה יותר. אפשר גם לשדרג לפרסום בבאנר — ולתפוס מקום בולט בעמוד הבית.
                            </p>
                        </div>
                    </div>

                    {/* CTA Section */}
                    <div className="bg-slate-900 rounded-3xl p-10 md:p-16 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                        <div className="relative z-10">
                            <h2 className="text-3xl md:text-5xl font-black text-white mb-6">
                                מוכנים להצטרף למהפכה?
                            </h2>
                            <p className="text-slate-400 text-lg mb-8 max-w-2xl mx-auto">
                                הצטרפו למאות עסקים שכבר גילו את הכוח של פרסום המונים. ההרשמה קלה, מהירה, והתוצאות מדברות בעד עצמן.
                            </p>
                            <Link to={createPageUrl("Dashboard")}>
                                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white font-bold text-lg px-8 py-6 rounded-xl shadow-lg shadow-teal-500/20 transition-all hover:scale-105">
                                    התחל לפרסם בחינם
                                    <ArrowLeft className="w-5 h-5 mr-2" />
                                </Button>
                            </Link>
                        </div>
                    </div>

                </div>
            </section>
        </div>
    );
}