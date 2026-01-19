import React, { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export default function HeroSection({ onSearch }) {
    const [searchTerm, setSearchTerm] = useState("");

    const handleSearch = (e) => {
        e.preventDefault();
        onSearch(searchTerm);
    };

    return (
        <section className="relative bg-white py-16 md:py-24 px-4 text-center border-b border-slate-100 overflow-hidden">
            {/* Background Decoration */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] bg-teal-50/50 rounded-full blur-3xl opacity-60" />
                <div className="absolute top-[40%] -left-[10%] w-[40%] h-[40%] bg-slate-50 rounded-full blur-3xl opacity-80" />
            </div>

            <div className="max-w-4xl mx-auto space-y-8 relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                >
                    <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-100 px-4 py-1.5 rounded-full text-sm font-semibold text-slate-600 mb-6 shadow-sm">
                        <Sparkles className="w-4 h-4 text-teal-500" />
                        <span>הדרך החדשה למצוא בעלי מקצוע</span>
                    </div>

                    <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-900 leading-[1.1] tracking-tight">
                        כל בעלי המקצוע של הקהילה <br className="hidden md:block"/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-teal-500">
                            במקום אחד.
                        </span>
                    </h1>
                </motion.div>
                
                <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
                    className="text-xl text-slate-500 max-w-2xl mx-auto font-medium leading-relaxed"
                >
                    חיפוש מהיר, אמין ויעיל של עסקים ובעלי מקצוע איכותיים מהמגזר,
                    <br className="hidden sm:block" />
                    עם המלצות אמיתיות מהקהילה.
                </motion.p>

                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="max-w-2xl mx-auto mt-12 relative"
                >
                    <form onSubmit={handleSearch} className="relative group">
                        <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none z-10">
                            <Search className="h-6 w-6 text-slate-400 group-focus-within:text-teal-600 transition-colors duration-300" />
                        </div>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="מה את/ה מחפש/ת? (לדוגמה: אינסטלטור, גרפיקאית...)"
                            className="w-full p-6 pr-14 pl-32 rounded-2xl border-2 border-slate-100 bg-white/80 backdrop-blur-xl text-slate-900 text-lg shadow-xl shadow-slate-200/40 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all duration-300 placeholder:text-slate-400"
                        />
                        <button 
                            type="submit"
                            className="absolute left-2.5 top-2.5 bottom-2.5 bg-slate-900 hover:bg-teal-600 text-white px-8 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-teal-500/25 hover:scale-[1.02] active:scale-[0.98]"
                        >
                            חפש
                        </button>
                    </form>
                    
                    {/* Decorative shadow for the input */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-teal-500/20 to-slate-500/20 rounded-3xl blur-xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </motion.div>
            </div>
        </section>
    );
}