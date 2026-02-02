import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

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
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-white"
                >
                    <div className="relative flex flex-col items-center">
                        <motion.h1 
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight mb-6"
                        >
                            פרסום המונים
                            <span className="text-teal-600 text-5xl md:text-7xl">.</span>
                        </motion.h1>
                        
                        <div className="w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 1.5, ease: "easeInOut" }}
                                className="h-full bg-teal-600 rounded-full"
                            />
                        </div>
                        
                        <motion.p
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                            className="text-slate-400 mt-4 text-sm font-medium tracking-wide"
                        >
                            טוען את הקהילה...
                        </motion.p>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}