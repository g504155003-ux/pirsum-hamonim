import React from 'react';
import AlephonPageHeader from './AlephonPageHeader';

export default function AlephonLetterIndex({ categoryPageMap }) {
    // Group categories by first Hebrew letter
    const letterMap = {};
    Object.entries(categoryPageMap).forEach(([cat, page]) => {
        const letter = cat.trim().charAt(0);
        if (!letterMap[letter]) letterMap[letter] = [];
        letterMap[letter].push({ cat, page });
    });

    // Sort letters by Hebrew collation
    const sortedLetters = Object.keys(letterMap).sort((a, b) => a.localeCompare(b, 'he'));

    return (
        <div className="bg-white shadow-xl mb-6 relative overflow-hidden" style={{
            width: '210mm',
            minHeight: '297mm',
            margin: '0 auto 24px',
            padding: '0',
            pageBreakAfter: 'always',
            display: 'flex',
            flexDirection: 'column',
        }}>
            {/* Border */}
            <div className="absolute inset-3 border-2 border-slate-700 rounded pointer-events-none" style={{ zIndex: 1 }} />
            <div className="absolute inset-4 border border-teal-500 rounded pointer-events-none" style={{ zIndex: 1 }} />

            <AlephonPageHeader pageNumber={2} isEven={true} categoryLabel="אינדקס לפי אותיות" />

            <div className="flex-1 px-12 pt-6 pb-10 relative z-10">
                <h2 className="text-2xl font-black text-slate-900 text-center mb-2 border-b-2 border-teal-500 pb-3">
                    אינדקס קטגוריות לפי א"ב
                </h2>
                <p className="text-center text-slate-500 text-sm mb-8">לחץ על אות כדי לנווט לקטגוריה המתאימה</p>

                <div className="grid grid-cols-2 gap-x-10 gap-y-1">
                    {sortedLetters.map(letter => (
                        <div key={letter} className="mb-4">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-2xl font-black text-teal-600 w-8">{letter}</span>
                                <div className="flex-1 h-px bg-teal-200" />
                            </div>
                            {letterMap[letter]
                                .sort((a, b) => a.cat.localeCompare(b.cat, 'he'))
                                .map(({ cat, page }) => (
                                    <div key={cat} className="flex items-baseline justify-between pr-10 py-0.5">
                                        <span className="text-slate-800 text-sm font-medium">{cat}</span>
                                        <span className="text-slate-400 flex-1 border-b border-dotted border-slate-300 mx-2 mb-0.5" />
                                        <span className="text-slate-600 text-sm font-bold min-w-[2rem] text-left">{page}</span>
                                    </div>
                                ))
                            }
                        </div>
                    ))}
                </div>
            </div>

            <div className="text-center pb-6 text-xs text-slate-300 relative z-10">פרסום המונים • {new Date().getFullYear()}</div>
        </div>
    );
}