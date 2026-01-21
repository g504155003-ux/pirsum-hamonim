import React from 'react';
import { motion } from 'framer-motion';

export default function LoadingSpinner({ size = "md", className = "" }) {
    const sizeClasses = {
        sm: "w-6 h-6",
        md: "w-10 h-10",
        lg: "w-16 h-16"
    };

    return (
        <div className={`relative flex items-center justify-center ${className}`}>
            <motion.div
                className={`${sizeClasses[size]} border-4 border-slate-100 rounded-full`}
            />
            <motion.div
                className={`absolute ${sizeClasses[size]} border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent rounded-full`}
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
                className={`absolute ${sizeClasses[size]} border-4 border-t-transparent border-r-transparent border-b-purple-500 border-l-transparent rounded-full opacity-50`}
                animate={{ rotate: -180 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            />
        </div>
    );
}