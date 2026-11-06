import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function PromoImageDialog({ open, onOpenChange, imageUrl, title }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent dir="rtl" className="max-w-lg p-4">
                <DialogHeader>
                    <DialogTitle className="text-base font-bold text-slate-900 text-right">
                        {title || 'פרטי המבצע או העדכון'}
                    </DialogTitle>
                </DialogHeader>
                {imageUrl && (
                    <img
                        src={imageUrl}
                        alt={title || 'פרטי המבצע'}
                        className="w-full max-h-[75vh] object-contain rounded-lg bg-slate-50"
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}