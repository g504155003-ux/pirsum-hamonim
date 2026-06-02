import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Gift, Sparkles } from 'lucide-react';
import NewsletterSignupModal from './NewsletterSignupModal';

export default function NewsletterBanner({ config }) {
    const [modalOpen, setModalOpen] = useState(false);

    const title = config?.title || 'ניוזלטר המבצעים של פרסום המונים';
    const description = config?.description || 'הצטרפו לניוזלטר המבצעים וקבלו רק מבצעים והטבות שמתפרסמים באתר.';
    const ctaText = config?.cta_text || 'אני רוצה להצטרף';

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="max-w-2xl mx-auto"
            >
                <div onClick={() => setModalOpen(true)} className="cursor-pointer relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 shadow-xl shadow-teal-200/50 px-4 py-3 sm:px-6 sm:py-5 flex flex-row sm:flex-row items-center gap-3 sm:gap-6">
                    {/* Background pattern */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                        <div className="absolute -top-8 -left-8 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
                        <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-emerald-300/20 rounded-full blur-xl" />
                    </div>

                    {/* Icon */}
                    <div className="relative flex-shrink-0 w-10 h-10 sm:w-14 sm:h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-inner">
                        <Bell className="w-7 h-7 text-white" />
                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-4 w-4 bg-yellow-400 items-center justify-center">
                                <Sparkles className="w-2.5 h-2.5 text-yellow-800" />
                            </span>
                        </span>
                    </div>

                    {/* Text */}
                    <div className="relative flex-grow text-right">
                        <h3 className="text-white font-black text-sm sm:text-lg leading-tight mb-0.5 sm:mb-1">
                            {title}
                        </h3>
                        <p className="text-teal-100 text-xs sm:text-sm leading-relaxed hidden sm:block">
                            {description}
                        </p>
                    </div>

                    {/* CTA */}
                    <div className="relative flex-shrink-0">
                        <button
                            onClick={() => setModalOpen(true)}
                            className="bg-white text-teal-700 hover:bg-teal-50 font-black text-xs sm:text-sm px-3 py-2 sm:px-5 sm:py-3 rounded-xl shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 whitespace-nowrap flex items-center gap-1 sm:gap-2"
                        >
                            <Gift className="w-4 h-4" />
                            {ctaText}
                        </button>
                    </div>
                </div>
            </motion.div>

            <NewsletterSignupModal open={modalOpen} onClose={() => setModalOpen(false)} />
        </>
    );
}