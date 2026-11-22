import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Logo } from '@/components/ds';

export default function HomePreloader() {
     const [isVisible, setIsVisible] = useState(() => {
         const hasShown = localStorage.getItem('homePreloaderShown');
         return !hasShown;
     });

     useEffect(() => {
         if (isVisible) {
             const timer = setTimeout(() => {
                 setIsVisible(false);
                 localStorage.setItem('homePreloaderShown', 'true');
             }, 2000);
             return () => clearTimeout(timer);
         }
     }, [isVisible]);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="ds-root fixed inset-0 z-[100] flex items-center justify-center bg-[var(--ds-surface-cream)]"
                >
                    <div className="relative flex flex-col items-center">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="mb-7"
                        >
                            <Logo className="text-[52px] md:text-[72px]" />
                        </motion.div>

                        <div className="h-1.5 w-64 overflow-hidden rounded-full bg-[rgba(17,69,122,0.1)]">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 1.5, ease: "easeInOut" }}
                                className="h-full rounded-full bg-[var(--ds-yellow)]"
                            />
                        </div>

                        <motion.p
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                            className="mt-4 text-sm font-semibold text-[var(--ds-blue)]"
                        >
                            יש לכם משהו טוב? חייבים לגלות אותו.
                        </motion.p>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}