import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, MessageCircle } from 'lucide-react';
import { createPageUrl } from '@/utils';

/** מוצג לשולח שכתובת המייל שלו נחסמה לשליחת הודעות לעסקים. הכפתור פותח את טופס הפנייה לאתר, ממולא מראש. */
export default function BlockedSenderNotice({ name = '', email = '' }) {
    return (
        <div role="alert" dir="rtl" className="rounded-xl border border-red-200 bg-red-50 p-4 text-right space-y-3">
            <p className="flex items-center gap-2 font-bold text-red-900">
                <Lock className="w-4 h-4 flex-shrink-0" />
                ההודעה לא נשלחה
            </p>
            <p className="text-sm leading-relaxed text-red-900">
                כתובת המייל שלך נעולה לשליחת הודעות לעסקים באתר. לבירור הסיבה או לבקשה להסרת החסימה, אפשר לפנות לצוות התמיכה שלנו.
            </p>
            {/* הפרטים עוברים בזיכרון הניווט ולא בכתובת הדף */}
            <Link
                to={createPageUrl('Contact')}
                state={{
                    contactPrefill: {
                        name,
                        email,
                        message: 'שלום, כתובת המייל שלי נעולה לשליחת הודעות לעסקים באתר. אשמח לברר את הסיבה.',
                    },
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
                <MessageCircle className="w-4 h-4" />
                פנייה לפרסום המונים
            </Link>
        </div>
    );
}
