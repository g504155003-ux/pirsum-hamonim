import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Ban, ChevronDown, ChevronUp } from 'lucide-react';

/** חסימת כתובות מייל משליחת הודעות לבעלי עסקים. */
export default function BlockedSendersPanel({ blocked, onBlock, onUnblock, disabled }) {
    const [open, setOpen] = useState(false);
    const [email, setEmail] = useState('');

    const submit = async (e) => {
        e.preventDefault();
        if (await onBlock(email)) setEmail('');
    };

    return (
        <div className="border border-slate-200 rounded-lg bg-white">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="w-full flex items-center gap-2 px-4 py-3 text-sm font-bold text-slate-800"
            >
                <Ban className="w-4 h-4 text-red-700" />
                שולחים חסומים ({blocked.length})
                {open ? <ChevronUp className="w-4 h-4 mr-auto" /> : <ChevronDown className="w-4 h-4 mr-auto" />}
            </button>
            {open && (
                <div className="px-4 pb-4 space-y-3">
                    <p className="text-sm text-slate-600">מכתובת חסומה אי אפשר לשלוח הודעות לאף עסק באתר.</p>
                    <form onSubmit={submit} className="flex flex-wrap gap-2">
                        <Input
                            type="email"
                            required
                            dir="ltr"
                            aria-label="מייל לחסימה"
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="flex-1 min-w-[200px]"
                        />
                        <Button type="submit" variant="destructive" disabled={disabled}>חסום מייל</Button>
                    </form>
                    {blocked.length > 0 && (
                        <ul className="divide-y divide-slate-100">
                            {blocked.map((b) => (
                                <li key={b.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                                    <span dir="ltr" className="font-medium text-slate-900 break-all">{b.email}</span>
                                    {b.blocked_by && <span className="text-xs text-slate-500">נחסם על ידי {b.blocked_by}</span>}
                                    <Button type="button" size="sm" variant="ghost" className="mr-auto" disabled={disabled} onClick={() => onUnblock(b)}>
                                        בטל חסימה
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
