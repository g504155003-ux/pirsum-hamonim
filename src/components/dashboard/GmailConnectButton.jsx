import React, { useState, useEffect } from 'react';
import { getGmailConnectionStatus } from '@/functions/getGmailConnectionStatus';
import { CheckCircle, Loader2 } from 'lucide-react';

export default function GmailConnectButton() {
    const [connected, setConnected] = useState(false);
    const [connectedEmail, setConnectedEmail] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getGmailConnectionStatus({})
            .then(res => {
                setConnected(res?.data?.connected === true);
                setConnectedEmail(res?.data?.email || '');
            })
            .catch(() => setConnected(false))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                בודק חיבור...
            </div>
        );
    }

    if (connected) {
        return (
            <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <div className="text-right">
                    <p className="text-sm font-bold text-green-800">Gmail מחובר ✓</p>
                    <p className="text-xs text-green-600" style={{ direction: 'ltr', textAlign: 'left' }}>{connectedEmail}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <p className="text-sm text-red-700 font-medium">Gmail לא מחובר — פנה למנהל המערכת</p>
        </div>
    );
}