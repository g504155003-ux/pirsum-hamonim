import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { Mail, Eye, MousePointerClick, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const EMAIL_TYPE_LABELS = {
    message: { label: 'הודעה', color: 'bg-slate-100 text-slate-700' },
    push: { label: 'מייל דחיפה', color: 'bg-yellow-100 text-yellow-700' },
    warning1: { label: 'התראה 1', color: 'bg-orange-100 text-orange-700' },
    warning2: { label: 'התראה 2', color: 'bg-red-100 text-red-700' },
    inquiry: { label: 'בירור', color: 'bg-purple-100 text-purple-700' },
    inquiry_renewal: { label: 'בירור חידוש', color: 'bg-amber-100 text-amber-700' },
    approval: { label: 'אישור', color: 'bg-green-100 text-green-700' },
};

function StatusIcon({ email }) {
    if (email.bounced_at) return (
        <span title={`נכשל - ${format(new Date(email.bounced_at), 'd/M HH:mm')}`}>
            <AlertTriangle className="w-4 h-4 text-red-500" />
        </span>
    );
    if (email.clicked_at) return (
        <span title={`נלחץ - ${format(new Date(email.clicked_at), 'd/M HH:mm')}`}>
            <MousePointerClick className="w-4 h-4 text-teal-600" />
        </span>
    );
    if (email.opened_at) return (
        <span title={`נפתח - ${format(new Date(email.opened_at), 'd/M HH:mm')}`}>
            <Eye className="w-4 h-4 text-green-600" />
        </span>
    );
    if (email.delivered_at) return (
        <span title={`נמסר - ${format(new Date(email.delivered_at), 'd/M HH:mm')}`}>
            <CheckCircle className="w-4 h-4 text-blue-500" />
        </span>
    );
    return (
        <span title="נשלח (טרם נמסר/נפתח)">
            <Clock className="w-4 h-4 text-slate-400" />
        </span>
    );
}

function StatusText({ email }) {
    if (email.bounced_at) return <span className="text-red-600 text-xs">נכשל</span>;
    if (email.clicked_at) return <span className="text-teal-600 text-xs font-semibold">נלחץ ✓</span>;
    if (email.opened_at) return <span className="text-green-600 text-xs font-semibold">נפתח ✓</span>;
    if (email.delivered_at) return <span className="text-blue-500 text-xs">נמסר</span>;
    return <span className="text-slate-400 text-xs">נשלח</span>;
}

export default function AdminEmailHistory({ businessId }) {
    const [emails, setEmails] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!businessId) return;
        base44.entities.AdminEmail.filter({ business_id: businessId }, '-sent_at', 20)
            .then(setEmails)
            .catch(() => setEmails([]))
            .finally(() => setLoading(false));
    }, [businessId]);

    if (loading) return <p className="text-xs text-slate-400 mt-2">טוען...</p>;
    if (emails.length === 0) return (
        <p className="text-xs text-slate-400 mt-2 text-right">אין מיילים שנשלחו מהניהול</p>
    );

    return (
        <div className="mt-3">
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2 justify-end text-sm">
                מיילים מניהול ({emails.length})
                <Mail className="w-4 h-4 text-slate-500" />
            </h4>
            <div className="space-y-1">
                {emails.map((email) => {
                    const typeInfo = EMAIL_TYPE_LABELS[email.email_type] || { label: email.email_type, color: 'bg-slate-100 text-slate-700' };
                    return (
                        <div key={email.id} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <StatusIcon email={email} />
                                <StatusText email={email} />
                            </div>
                            <div className="flex-1 text-right min-w-0">
                                <div className="flex items-center gap-2 justify-end flex-wrap">
                                    <span className="text-xs text-slate-500">
                                        {format(new Date(email.sent_at), 'd בMMM HH:mm', { locale: he })}
                                    </span>
                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeInfo.color}`}>
                                        {typeInfo.label}
                                    </span>
                                </div>
                                {email.subject && (
                                    <p className="text-xs text-slate-600 truncate mt-0.5">{email.subject}</p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-slate-400 justify-end">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> נשלח</span>
                <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-blue-400" /> נמסר</span>
                <span className="flex items-center gap-1"><Eye className="w-3 h-3 text-green-500" /> נפתח</span>
                <span className="flex items-center gap-1"><MousePointerClick className="w-3 h-3 text-teal-500" /> נלחץ</span>
            </div>
        </div>
    );
}