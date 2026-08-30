import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getGmailConnectionStatus } from '@/functions/getGmailConnectionStatus';
import { getMyGmailConnector } from '@/functions/getMyGmailConnector';
import { DEFAULT_CONNECTOR_ID } from '@/lib/gmailConnectors';
import { Button } from '@/components/ui/button';
import { AlertCircle, Loader2, ExternalLink } from 'lucide-react';

/**
 * הודעת חיבור-מחדש אוטומטית ל-Gmail — מוצגת כאשר שליחת מייל נכשלת בגלל
 * שגיאת "insufficient authentication scopes" (הטוקן האישי חסר את סקופ gmail.send).
 * כפתור "חבר Gmail מחדש" פותח את זרימת ההרשאה מחדש, ולאחר סגירת החלון מאמת
 * את סטטוס החיבור וקורא ל-onReconnected.
 */
export default function GmailReconnectPrompt({ onReconnected, message }) {
    const [connectorId, setConnectorId] = useState(DEFAULT_CONNECTOR_ID);
    const [connecting, setConnecting] = useState(false);

    useEffect(() => {
        getMyGmailConnector({})
            .then((res) => { if (res?.data?.connector_id) setConnectorId(res.data.connector_id); })
            .catch(() => {});
    }, []);

    const handleReconnect = async () => {
        setConnecting(true);
        try {
            const url = await base44.connectors.connectAppUser(connectorId);
            const popup = window.open(url, '_blank', 'width=600,height=700,scrollbars=yes');
            const timer = setInterval(() => {
                if (!popup || popup.closed) {
                    clearInterval(timer);
                    (async () => {
                        try {
                            const res = await getGmailConnectionStatus({});
                            if (res?.data?.connected === true && onReconnected) onReconnected();
                        } catch { /* ignore */ }
                        setConnecting(false);
                    })();
                }
            }, 500);
        } catch (e) {
            setConnecting(false);
        }
    };

    return (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-4 text-right space-y-3">
            <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                    <h4 className="font-bold text-amber-900 mb-1">חיבור ה-Gmail חסר הרשאת שליחה</h4>
                    <p className="text-amber-800 text-sm leading-relaxed">
                        {message || 'חיבור ה-Gmail שלך אינו כולל הרשאת שליחת מיילים. יש לחבר מחדש כדי לאשר שליחה, ולאחר מכן ניתן יהיה לשלוח שוב.'}
                    </p>
                </div>
            </div>
            <Button
                onClick={handleReconnect}
                disabled={connecting}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2">
                {connecting ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> מחבר מחדש...</>
                ) : (
                    <><ExternalLink className="w-4 h-4" /> חבר Gmail מחדש</>
                )}
            </Button>
        </div>
    );
}