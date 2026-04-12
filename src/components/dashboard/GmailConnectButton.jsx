import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getGmailConnectionStatus } from '@/functions/getGmailConnectionStatus';
import { Button } from '@/components/ui/button';
import { Mail, CheckCircle, Loader2, X } from 'lucide-react';

const CONNECTOR_ID = '69db99c0c85742b338b6e259';

export default function GmailConnectButton() {
    const [connected, setConnected] = useState(false);
    const [connectedEmail, setConnectedEmail] = useState('');
    const [loading, setLoading] = useState(true);

    const checkConnection = async () => {
        try {
            const res = await getGmailConnectionStatus({});
            setConnected(res?.data?.connected === true);
            setConnectedEmail(res?.data?.email || '');
        } catch {
            setConnected(false);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkConnection();
    }, []);

    const handleConnect = async () => {
        const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
        const popup = window.open(url, '_blank');
        const timer = setInterval(() => {
            if (!popup || popup.closed) {
                clearInterval(timer);
                setLoading(true);
                checkConnection();
            }
        }, 500);
    };

    const handleDisconnect = async () => {
        await base44.connectors.disconnectAppUser(CONNECTOR_ID);
        setConnected(false);
        setConnectedEmail('');
    };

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
                <div className="flex-1 text-right">
                    <p className="text-sm font-bold text-green-800">Gmail מחובר ✓</p>
                    <p className="text-xs text-green-600" style={{ direction: 'ltr', textAlign: 'left' }}>{connectedEmail}</p>
                    <p className="text-xs text-green-500">מיילים פרסומיים יישלחו מכתובת זו</p>
                </div>
                <button onClick={handleDisconnect} className="text-slate-400 hover:text-red-500 transition-colors" title="נתק Gmail">
                    <X className="w-4 h-4" />
                </button>
            </div>
        );
    }

    return (
        <Button
            onClick={handleConnect}
            className="bg-white border-2 border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400 font-semibold shadow-sm"
            variant="outline"
        >
            <Mail className="w-4 h-4 ml-2" />
            חבר את ה-Gmail שלך לשליחת פרסומים
        </Button>
    );
}