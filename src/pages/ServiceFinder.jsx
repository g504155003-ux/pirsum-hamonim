import React, { useRef } from 'react';
import { Bot, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ServiceFinderChat from '@/components/service-finder/ServiceFinderChat';

// מסך מוצא השירותים — צ'אט עם סוכן החיפוש
export default function ServiceFinder() {
    const chatRef = useRef(null);

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-6 flex flex-col gap-4" dir="rtl">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="inline-flex shrink-0 items-center justify-center p-3 bg-teal-100 rounded-full">
                        <Bot className="w-7 h-7 text-teal-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">מוצא השירותים</h1>
                        <p className="text-slate-500 text-sm">מחפש בעל מקצוע ומעיין בפרופילים מקצועיים</p>
                    </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => chatRef.current?.startNewChat()} className="h-10 gap-1.5 text-sm sm:h-8 sm:text-xs">
                    <Plus className="w-3.5 h-3.5" />
                    שיחה חדשה
                </Button>
            </div>

            <ServiceFinderChat ref={chatRef} />
        </div>
    );
}