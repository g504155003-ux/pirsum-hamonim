import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Rocket, HelpCircle, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

export default function HeroSection() {
    return (
        <div className="relative bg-gradient-to-br from-purple-700 via-purple-600 to-purple-800 rounded-3xl overflow-hidden mb-6">
            {/* Background Elements */}
            <div className="absolute inset-0">
                <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-400/20 rounded-full blur-[80px]"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-400/30 rounded-full blur-[60px]"></div>
            </div>

            <div className="relative z-10 px-6 py-10 md:py-14 text-center">
                {/* Logo */}
                <motion.div 
                    className="mb-4"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                >
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68bc9c6dd094981d49282e0d/cadeb50da_-removebg-preview.png" 
                        alt="פרסום המונים" 
                        className="mx-auto h-24 md:h-32 object-contain drop-shadow-2xl"
                    />
                </motion.div>

                {/* Headline */}
                <motion.h1 
                    className="text-2xl md:text-4xl font-black text-white mb-3"
                    style={{
                        textShadow: '0 4px 8px rgba(0, 0, 0, 0.3), 0 8px 16px rgba(0, 0, 0, 0.2), 0 0 30px rgba(255, 255, 255, 0.1)',
                        transform: 'perspective(500px) rotateX(2deg)',
                        letterSpacing: '0.02em'
                    }}
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                >
                    מאגר עסקים ונותני שירות למגזר החרדי
                </motion.h1>

                {/* Subtitle */}
                <motion.p 
                    className="text-base md:text-lg text-purple-100 max-w-xl mx-auto mb-6"
                    style={{
                        textShadow: '0 2px 6px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.2)'
                    }}
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                >
                    מחפשים בעלי מקצוע מהקהילה? כאן תמצאו עסקים ונותני שירות איכותיים במקום אחד
                </motion.p>

                {/* CTA Buttons */}
                <motion.div 
                    className="flex flex-col sm:flex-row items-center justify-center gap-3"
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.4 }}
                >
                    <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 shadow-2xl">
                        <span 
                            className="text-white text-sm font-semibold"
                            style={{
                                textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)'
                            }}
                        >
                            בעל עסק?
                        </span>
                        <Link to={createPageUrl("Dashboard")}>
                            <motion.button 
                                className="bg-yellow-400 hover:bg-yellow-300 text-purple-900 px-4 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1 shadow-lg"
                                whileHover={{ scale: 1.05, boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)' }}
                                whileTap={{ scale: 0.95 }}
                                style={{
                                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
                                }}
                            >
                                הצטרף אלינו
                                <ArrowLeft className="h-4 w-4" />
                            </motion.button>
                        </Link>
                    </div>
                    
                    <Link to={createPageUrl("About")}>
                        <motion.button 
                            className="bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/30 text-white px-4 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1 shadow-lg"
                            whileHover={{ scale: 1.05, boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)' }}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)'
                            }}
                        >
                            <HelpCircle className="h-4 w-4" />
                            איך זה עובד?
                        </motion.button>
                    </Link>
                </motion.div>

                {/* Promo Badge */}
                <motion.div 
                    className="mt-4 inline-flex items-center gap-2 bg-white/95 backdrop-blur-sm text-purple-800 px-4 py-2 rounded-full font-bold text-xs md:text-sm shadow-2xl"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                    style={{
                        boxShadow: '0 8px 20px rgba(0, 0, 0, 0.2), 0 4px 10px rgba(139, 92, 246, 0.3)'
                    }}
                >
                    <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span style={{ textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)' }}>
                        🎁 100 העסקים הראשונים - 3 חודשים חינם! ואח"כ רק ב-13 ₪ לחודש
                    </span>
                </motion.div>

                {/* Scroll Indicator */}
                <motion.div 
                    className="mt-8 flex flex-col items-center gap-2 bg-yellow-400/20 backdrop-blur-sm border-2 border-yellow-400/50 rounded-2xl px-6 py-4"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.7 }}
                >
                    <p className="text-yellow-300 text-lg md:text-xl font-black" style={{ textShadow: '0 3px 6px rgba(0, 0, 0, 0.5), 0 0 20px rgba(234, 179, 8, 0.3)' }}>
                        👇 גלול למטה לצפייה בעסקים 👇
                    </p>
                    <motion.div
                        animate={{ y: [0, 12, 0] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                        className="bg-yellow-400 rounded-full p-2 shadow-2xl"
                        style={{ boxShadow: '0 0 30px rgba(234, 179, 8, 0.6), 0 8px 20px rgba(0, 0, 0, 0.3)' }}
                    >
                        <ChevronDown className="w-10 h-10 text-purple-900" strokeWidth={4} />
                    </motion.div>
                </motion.div>
            </div>
        </div>
    );
}