import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import CountUpNumber from '@/components/home/CountUpNumber';

export default function WhyJoinSection({ hideBusinessCount = false }) {
    const { data: activeBusinesses, isLoading, isError } = useQuery({
        queryKey: ['activeBusinessCount'],
        queryFn: async () => {
            const res = await base44.functions.invoke('getActiveBusinessCount', {});
            const total = res?.data?.count ?? res?.count ?? 0;
            return typeof total === 'number' ? total : 0;
        },
        staleTime: 1000 * 60 * 5,
        retry: 1,
    });

    const isPending = isLoading && typeof activeBusinesses !== 'number';
    const countValue = typeof activeBusinesses === 'number' ? activeBusinesses : 0;
    const displayCount = countValue > 0 ? Math.floor(countValue / 10) * 10 : 0;
    return (
        <section className="py-12 md:py-20 bg-slate-900 text-white overflow-hidden relative">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-teal-900/20 to-transparent" />
            <div className="absolute bottom-0 left-0 w-1/3 h-full bg-gradient-to-r from-purple-900/20 to-transparent" />
            
            <div className="container mx-auto px-4 relative z-10">
                <div className={`grid ${hideBusinessCount ? 'md:grid-cols-1' : 'md:grid-cols-2'} gap-8 lg:gap-16 items-center max-w-6xl mx-auto`}>
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                    >
                        <div className="inline-block bg-teal-500/10 text-teal-400 font-bold px-4 py-1.5 rounded-full text-sm mb-4 border border-teal-500/20">
                            לעסקים ובעלי מקצוע
                        </div>
                        <h2 className="text-3xl md:text-5xl font-black mb-4 leading-tight">
                            הגדל את העסק שלך <br/>
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-teal-200">
                                בתוך הקהילה.
                            </span>
                        </h2>
                        <p className="text-slate-400 text-base md:text-lg mb-6 leading-relaxed">
                            הצטרף למאות בעלי מקצוע שכבר נהנים מחשיפה ממוקדת, המלצות אמינות וקהל לקוחות נאמן שמעריך איכות ושירות.
                        </p>
                        
                        <div className="space-y-3 mb-8">
                            {[
                                'פרופיל עסקי מתקדם ומעוצב',
                                'מערכת המלצות ודירוגים מאומתת',
                                'חשיפה ממוקדת לקהל איכותי',
                                'ללא דמי מנוי - משלמים רק בזיכויים חברתיים'
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-3">
                                    <CheckCircle2 className="w-5 h-5 text-teal-500 flex-shrink-0" />
                                    <span className="text-slate-300">{item}</span>
                                </div>
                            ))}
                        </div>
                        
                        <Link to={createPageUrl("Dashboard")}>
                            <Button className="h-14 px-8 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-lg shadow-lg shadow-teal-900/50 hover:scale-105 transition-all">
                                הצטרף עכשיו בחינם
                                <ArrowLeft className="mr-2 w-5 h-5" />
                            </Button>
                        </Link>
                    </motion.div>
                    
                    {!hideBusinessCount && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                        className="relative"
                    >
                        <div className="aspect-square rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-8 flex flex-col justify-center items-center text-center shadow-2xl relative overflow-hidden group">
                            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10" />
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-teal-500/20 blur-[100px] rounded-full pointer-events-none group-hover:bg-teal-500/30 transition-all duration-1000" />
                            
                            <h3 className="text-2xl font-bold mb-2 relative z-10">כבר</h3>
                            <div className="text-7xl font-black text-white mb-2 relative z-10 tracking-tighter">
                                {isPending ? (
                                    <span className="inline-block h-14 w-28 rounded-2xl bg-slate-700/70 animate-pulse align-middle" />
                                ) : displayCount > 0 ? (
                                    <CountUpNumber value={displayCount} />
                                ) : '—'}
                            </div>
                            <h3 className="text-xl text-slate-400 relative z-10">עסקים הצטרפו</h3>
                            {isError && (
                                <p className="text-xs text-slate-500 mt-1 relative z-10">לא הצלחנו לטעון את המספר כעת</p>
                            )}
                            
                            <div className="mt-8 flex -space-x-4 space-x-reverse relative z-10">
                                {[1,2,3,4].map(i => (
                                    <div key={i} className="w-12 h-12 rounded-full border-2 border-slate-800 bg-slate-700 flex items-center justify-center text-xs font-bold">
                                        {String.fromCharCode(64+i)}
                                    </div>
                                ))}
                                <div className="w-12 h-12 rounded-full border-2 border-slate-800 bg-teal-600 flex items-center justify-center text-xs font-bold text-white">
                                    {displayCount > 0 ? <CountUpNumber value={displayCount} /> : '—'}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                    )}
                </div>
            </div>
        </section>
    );
}