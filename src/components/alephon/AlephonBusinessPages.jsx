import React from 'react';
import AlephonPageHeader from './AlephonPageHeader';
import AlephonBusinessCard from './AlephonBusinessCard';

export default function AlephonBusinessPages({ businessPages }) {
    return (
        <>
            {businessPages.map((page) => {
                const isEven = page.pageNumber % 2 === 0;
                const categoryLabel = page.top
                    ? (page.top.main_category || (page.top.categories && page.top.categories[0]) || '')
                    : '';

                return (
                    <div
                        key={page.pageNumber}
                        className="bg-white shadow-xl mb-6 relative overflow-hidden"
                        style={{
                            width: '210mm',
                            minHeight: '297mm',
                            margin: '0 auto 24px',
                            padding: '0',
                            pageBreakAfter: 'always',
                            display: 'flex',
                            flexDirection: 'column',
                        }}
                    >
                        {/* Border */}
                        <div className="absolute inset-3 border-2 border-slate-700 rounded pointer-events-none" style={{ zIndex: 1 }} />
                        <div className="absolute inset-4 border border-teal-500 rounded pointer-events-none" style={{ zIndex: 1 }} />

                        <AlephonPageHeader
                            pageNumber={page.pageNumber}
                            isEven={isEven}
                            categoryLabel={categoryLabel}
                        />

                        {/* 3 business cards */}
                        <div className="flex-1 flex flex-col gap-4 px-8 py-5 relative z-10">
                            {page.top && <AlephonBusinessCard business={page.top} />}
                            {page.middle && <AlephonBusinessCard business={page.middle} />}
                            {page.bottom && <AlephonBusinessCard business={page.bottom} />}
                        </div>

                        {/* Footer */}
                        <div className="text-center py-2 text-xs text-slate-300 border-t border-slate-100 relative z-10">
                            פרסום המונים • pirsum-hamonim.com
                        </div>
                    </div>
                );
            })}
        </>
    );
}