import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, Tag } from 'lucide-react';

// חלון מבצע גלובלי — מרונדר ישירות על ה-body כדי שלא יילכד בתוך כרטיס/קרוסלה בעמוד.
export default function PromoModal({ open, onClose, url, businessName }) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open || !url) return null;

    const isPdf = /\.pdf($|\?)/i.test(url);

    return createPortal(
        <div
            dir="rtl"
            className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div className="relative max-w-2xl w-full max-h-[90vh]" onClick={(event) => event.stopPropagation()}>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="סגור"
                    className="absolute -top-10 left-0 text-white hover:text-slate-300 transition-colors"
                >
                    <X className="w-7 h-7" />
                </button>
                <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
                    <div className="bg-slate-900 px-4 py-3 flex items-center gap-2">
                        <Tag className="w-4 h-4 text-red-400" />
                        <span className="text-white font-bold text-sm">מבצע מיוחד — {businessName}</span>
                    </div>
                    {isPdf ? (
                        <div className="bg-slate-50">
                            <div className="flex items-center justify-center gap-2 py-2 text-slate-600 text-xs font-bold border-b border-slate-200">
                                <FileText className="w-4 h-4" />
                                מסמך המבצע
                            </div>
                            <iframe
                                src={url}
                                title={`מבצע - ${businessName}`}
                                className="w-full h-[65vh]"
                            />
                        </div>
                    ) : (
                        <img
                            src={url}
                            alt={`מבצע - ${businessName}`}
                            className="w-full object-contain max-h-[70vh]"
                        />
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}