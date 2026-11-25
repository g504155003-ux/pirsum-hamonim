import React from 'react';

export default function AlephonPageHeader({ pageNumber, isEven, categoryLabel }) {
    // Even pages: page number on RIGHT | Odd pages: page number on LEFT
    return (
        <div className="flex items-center justify-between px-6 sm:px-8 py-3 border-b-2 border-slate-800 bg-slate-900 relative z-10" style={{ minHeight: '44px' }}>
            {isEven ? (
                <>
                    <span className="text-white font-black text-lg w-10 text-right">{pageNumber}</span>
                    <span className="text-white font-black text-lg tracking-wide">
                        פרסום המונים<span className="text-teal-400">.</span>
                    </span>
                    <span className="text-teal-300 text-sm font-medium w-24 sm:w-32 text-left leading-tight">{categoryLabel}</span>
                </>
            ) : (
                <>
                    <span className="text-teal-300 text-sm font-medium w-24 sm:w-32 text-right leading-tight">{categoryLabel}</span>
                    <span className="text-white font-black text-lg tracking-wide">
                        פרסום המונים<span className="text-teal-400">.</span>
                    </span>
                    <span className="text-white font-black text-lg w-10 text-left">{pageNumber}</span>
                </>
            )}
        </div>
    );
}