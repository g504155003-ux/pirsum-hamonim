import React, { useState } from 'react';
import { Search } from 'lucide-react';

export default function HeroSection({ onSearch }) {
    const [searchTerm, setSearchTerm] = useState("");

    const handleSearch = (e) => {
        e.preventDefault();
        onSearch(searchTerm);
    };

    return (
        <section className="bg-white py-12 md:py-20 px-4 text-center border-b border-slate-100">
            <div className="max-w-4xl mx-auto space-y-8">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 leading-tight">
                    כל בעלי המקצוע של הקהילה <br className="hidden md:block"/>
                    <span className="text-teal-600">במקום אחד.</span>
                </h1>
                
                <p className="text-lg text-slate-600 max-w-2xl mx-auto font-medium">
                    חיפוש מהיר, אמין ויעיל של עסקים ובעלי מקצוע איכותיים מהמגזר.
                </p>

                <div className="max-w-2xl mx-auto mt-10 relative">
                    <form onSubmit={handleSearch} className="relative group">
                        <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                            <Search className="h-6 w-6 text-slate-400 group-focus-within:text-teal-600 transition-colors" />
                        </div>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="מה את/ה מחפש/ת?"
                            className="w-full p-5 pr-12 rounded-2xl border-2 border-slate-100 bg-slate-50 text-slate-900 text-lg shadow-sm focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 focus:bg-white outline-none transition-all placeholder:text-slate-400"
                        />
                        <button 
                            type="submit"
                            className="absolute left-2 top-2 bottom-2 bg-slate-900 hover:bg-slate-800 text-white px-6 rounded-xl font-bold transition-colors"
                        >
                            חפש
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}