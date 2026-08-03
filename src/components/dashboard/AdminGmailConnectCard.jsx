import React from 'react';
import GmailConnectButton from '@/components/dashboard/GmailConnectButton';
import { Shield } from 'lucide-react';

export default function AdminGmailConnectCard() {
    return (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-1">
                <Shield className="w-4 h-4 text-slate-500" />
                <h3 className="font-bold text-slate-800">בדיקת חיבור Gmail (מנהלים בלבד)</h3>
            </div>
            <p className="text-sm text-slate-500 mb-4">
                חיבור אישי של חשבון Gmail לשליחת מיילים פרסומיים — לבדיקת זרימת ההרשאות.
            </p>
            <div className="max-w-md">
                <GmailConnectButton showInfoText={false} />
            </div>
        </div>
    );
}