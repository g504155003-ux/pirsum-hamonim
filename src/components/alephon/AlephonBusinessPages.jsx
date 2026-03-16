import React from 'react';
import AlephonPageHeader from './AlephonPageHeader';
import AlephonBusinessHalf from './AlephonBusinessHalf';

export default function AlephonBusinessPages({ businessPages, recommendationCounts = {} }) {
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

                        {/* Top half */}
                        <div className="flex-1 flex flex-col relative z-10">
                            <div className="flex-1 border-b-2 border-dashed border-slate-300">
                                {page.top && <AlephonBusinessHalf business={page.top} recommendationCount={recommendationCounts[page.top.id] || 0} />}
                            </div>
                            {/* Bottom half */}
                            <div className="flex-1">
                                {page.bottom
                                    ? <AlephonBusinessHalf business={page.bottom} recommendationCount={recommendationCounts[page.bottom.id] || 0} />
                                    : <div className="h-full flex items-center justify-center text-slate-200 text-sm italic">—</div>
                                }
                            </div>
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