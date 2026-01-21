import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket } from 'lucide-react';

export default function HomePreloader() {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        // Show for 2 seconds then fade out
        const timer = setTimeout(() => {
            setIsVisible(false);
        }, 2000);

        return () => clearTimeout(timer);
    }, []);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900"
                >
                    <div className="relative flex flex-col items-center">
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.5 }}
                            className="mb-8 relative"
                        >
                            <div className="absolute inset-0 bg-teal-500/20 blur-xl rounded-full animate-pulse"></div>
                            <Rocket className="w-20 h-20 text-white relative z-10" />
                        </motion.div>
                        
                        <motion.h1 
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.3 }}
                            className="text-3xl font-black text-white mb-2"
                        >
                            פרסום המונים.
                        </motion.h1>
                        
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ delay: 0.5, duration: 0.8 }}
                            className="h-1 bg-gradient-to-r from-teal-500 to-purple-600 rounded-full w-48"
                        />
                        
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.8 }}
                            className="text-slate-400 mt-4 text-sm tracking-widest"
                        >
                            טוען את הקהילה...
                        </motion.p>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}