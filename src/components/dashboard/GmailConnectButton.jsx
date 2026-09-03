import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getGmailConnectionStatus } from '@/functions/getGmailConnectionStatus';
import { getMyGmailConnector } from '@/functions/getMyGmailConnector';
import { Button } from '@/components/ui/button';
import { Mail, CheckCircle, Loader2, X, ExternalLink, AlertCircle, RefreshCw } from 'lucide-react';

import { DEFAULT_CONNECTOR_ID } from '@/lib/gmailConnectors';

export default function GmailConnectButton({ showInfoText = true, onConnected }) {
    const [connectorId, setConnectorId] = useState(DEFAULT_CONNECTOR_ID);
    const [connected, setConnected] = useState(false);
    const [connectedEmail, setConnectedEmail] = useState('');
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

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
        getMyGmailConnector({})
            .then((res) => { if (res?.data?.connector_id) setConnectorId(res.data.connector_id); })
            .catch(() => {});
        checkConnection();
    }, []);

    const handleConnect = async () => {
        setShowConfirm(false);
        setConnecting(true);
        try {
            const url = await base44.connectors.connectAppUser(connectorId);
            const popup = window.open(url, '_blank', 'width=600,height=700,scrollbars=yes');
            const timer = setInterval(() => {
                if (!popup || popup.closed) {
                    clearInterval(timer);
                    setConnecting(false);
                    setLoading(true);
                    checkConnection().then(() => {
                        if (onConnected) onConnected();
                    });
                }
            }, 500);
        } catch (e) {
            setConnecting(false);
        }
    };

    const handleDisconnect = async () => {
        await base44.connectors.disconnectAppUser(connectorId);
        setConnected(false);
        setConnectedEmail('');
    };

    if (loading) {
        return (
            <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>בודק חיבור Gmail...</span>
            </div>
        );
    }

    if (connected) {
        return (
            <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <div className="flex-1 text-right">
                    <p className="text-sm font-bold text-green-800">Gmail מחובר בהצלחה ✓</p>
                    <p className="text-xs text-green-600 mt-0.5" style={{ direction: 'ltr', textAlign: 'right' }}>{connectedEmail}</p>
                    {showInfoText && <p className="text-xs text-green-500 mt-0.5">מיילים פרסומיים ובקשות המלצה יישלחו מכתובת זו</p>}
                </div>
                <div className="flex flex-col gap-1.5 flex-shrink-0">
                    <Button
                        onClick={handleConnect}
                        disabled={connecting}
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5 text-xs border-green-300 text-green-700 hover:bg-green-100 gap-1.5"
                    >
                        {connecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                        החלף חשבון
                    </Button>
                    <Button
                        onClick={handleDisconnect}
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2.5 text-xs text-red-500 hover:bg-red-50 hover:text-red-600 gap-1.5"
                    >
                        <X className="w-3 h-3" />
                        נתק חשבון
                    </Button>
                </div>
            </div>
        );
    }

    // Confirmation step
    if (showConfirm) {
        return (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-bold text-blue-900">אישור חיבור Gmail</p>
                        <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                            תועבר לדף אישור של Google. יש לבחור את חשבון ה-Gmail שממנו תרצה שהמיילים הפרסומיים יישלחו ולאשר הרשאת שליחת מיילים בלבד.
                        </p>
                        <p className="text-xs text-blue-500 mt-1">⚡ האישור נפתח בחלון קופץ</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button
                        onClick={handleConnect}
                        disabled={connecting}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                    >
                        {connecting ? (
                            <><Loader2 className="w-3 h-3 animate-spin" /> מחבר...</>
                        ) : (
                            <><ExternalLink className="w-3 h-3" /> המשך לאישור Google</>
                        )}
                    </Button>
                    <Button
                        onClick={() => setShowConfirm(false)}
                        variant="ghost"
                        size="sm"
                        className="text-slate-500"
                    >
                        ביטול
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <Button
                onClick={() => setShowConfirm(true)}
                variant="outline"
                className="border-2 border-blue-300 text-blue-700 hover:bg-blue-50 hover:border-blue-400 font-semibold gap-2 w-full justify-center"
            >
                <Mail className="w-4 h-4" />
                חבר את ה-Gmail שלך לשליחת פרסומים
            </Button>
            {showInfoText && (
                <p className="text-xs text-slate-400 text-center">
                    נדרש כדי לשלוח מיילים פרסומיים מחשבונך האישי
                </p>
            )}
        </div>
    );
}