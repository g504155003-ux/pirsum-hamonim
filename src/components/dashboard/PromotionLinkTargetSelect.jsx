import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Link2 } from 'lucide-react';

/**
 * רשימה נפתחת לבחירת יעד הקישור (דף העסק / דף נחיתה) בתוך חלון השליחה במייל.
 * value: { type: 'business' } | { type: 'landing', id }
 */
export default function PromotionLinkTargetSelect({ value, landingPages = [], onChange }) {
    return (
        <div className="space-y-1.5">
            <Label className="text-sm font-bold text-slate-700 flex items-center gap-2 text-right">
                <Link2 className="w-4 h-4 text-slate-400" />
                לאיזה עמוד יפנה הקישור במייל?
            </Label>
            <Select value={value?.type === 'landing' ? value.id : 'business'} onValueChange={onChange}>
                <SelectTrigger className="w-full h-12 text-right border-2 border-slate-200 shadow-sm">
                    <SelectValue placeholder="בחר עמוד יעד" />
                </SelectTrigger>
                <SelectContent dir="rtl">
                    <SelectItem value="business">דף העסק</SelectItem>
                    {landingPages.map((page) => (
                        <SelectItem key={page.id} value={page.id}>
                            {page.name || 'דף נחיתה'}{page.is_active ? ' (פעיל)' : ''}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}