import React from 'react';

export default function AlephonCoverPage() {
    return (
        <div className="alephon-page relative bg-white shadow-xl mb-6 overflow-hidden" style={{
            width: '210mm',
            minHeight: '297mm',
            margin: '0 auto 24px',
            padding: '0',
            pageBreakAfter: 'always',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
        }}>
            {/* Decorative border */}
            <div className="absolute inset-3 border-4 border-slate-800 rounded pointer-events-none" style={{ zIndex: 1 }} />
            <div className="absolute inset-5 border border-teal-600 rounded pointer-events-none" style={{ zIndex: 1 }} />

            {/* Corner ornaments */}
            <CornerOrnament pos="top-3 right-3" />
            <CornerOrnament pos="top-3 left-3" rotate />
            <CornerOrnament pos="bottom-3 right-3" flipY />
            <CornerOrnament pos="bottom-3 left-3" rotate flipY />

            <div className="relative z-10 flex flex-col items-center justify-center text-center px-16 py-12">
                {/* Logo */}
                <div className="mb-8">
                    <h1 className="text-6xl font-black text-slate-900 tracking-tight leading-none">
                        פרסום המונים
                        <span className="text-teal-600">.</span>
                    </h1>
                    <div className="w-48 h-1.5 bg-gradient-to-l from-teal-500 to-transparent rounded-full mx-auto mt-3" />
                </div>

                {/* Tagline */}
                <p className="text-2xl font-bold text-slate-700 mb-6 leading-relaxed">
                    פלטפורמה לפרסום עסקים,<br />
                    נותני שירות ובעלי מקצוע<br />
                    <span className="text-teal-600">למגזר החרדי</span>
                </p>

                {/* Divider */}
                <div className="flex items-center gap-3 my-6 w-full max-w-xs">
                    <div className="flex-1 h-px bg-slate-300" />
                    <span className="text-slate-400 text-lg">✦</span>
                    <div className="flex-1 h-px bg-slate-300" />
                </div>

                {/* Description */}
                <p className="text-base text-slate-600 leading-relaxed max-w-sm mb-8 text-right">
                    פלטפורמה חדשנית שבה כל בעלי העסקים ונותני השירות מקבלים דף עסק מעוצב הכולל צירוף תמונות וקטלוגים מהעסק, אפשרות יצירת קשר עם לקוחות פוטנציאליים, צבירת המלצות מלקוחות מרוצים, ועוד.
                </p>

                {/* Bottom note */}
                <div className="mt-4 bg-teal-50 border border-teal-200 rounded-xl px-8 py-4">
                    <p className="text-teal-800 font-bold text-lg">
                        כל הפרטים בתוך האלפון שלנו...
                    </p>
                </div>

                {/* Website */}
                <p className="mt-10 text-slate-400 text-sm font-medium tracking-wide">
                    pirsum-hamonim.com
                </p>

                {/* Year */}
                <p className="mt-2 text-slate-300 text-xs">
                    {new Date().getFullYear()}
                </p>
            </div>
        </div>
    );
}

function CornerOrnament({ pos, rotate, flipY }) {
    const style = {
        transform: `${rotate ? 'scaleX(-1)' : ''} ${flipY ? 'scaleY(-1)' : ''}`.trim() || 'none',
        zIndex: 2,
    };
    return (
        <div className={`absolute ${pos} w-10 h-10`} style={style}>
            <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 2 L2 16 M2 2 L16 2" stroke="#0f172a" strokeWidth="3" strokeLinecap="round"/>
                <path d="M6 6 L6 12 M6 6 L12 6" stroke="#0d9488" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
        </div>
    );
}