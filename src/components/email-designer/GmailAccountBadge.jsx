import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getMyGmailConnector } from '@/functions/getMyGmailConnector';
import { DEFAULT_CONNECTOR_ID } from '@/lib/gmailConnectors';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Mail, ChevronDown, Loader2, RefreshCw, Unplug } from 'lucide-react';

/**
 * תג חשבון Gmail מחובר בעורך המיילים, עם אפשרות לנתק את החשבון
 * או לחבר מחדש / להחליף חשבון — בדומה ללוח הבקרה.
 */
export default function GmailAccountBadge({ gmailEmail, onChanged }) {
  const [connectorId, setConnectorId] = useState(DEFAULT_CONNECTOR_ID);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getMyGmailConnector({})
      .then((res) => { if (res?.data?.connector_id) setConnectorId(res.data.connector_id); })
      .catch(() => {});
  }, []);

  const handleReconnect = async () => {
    setBusy(true);
    try {
      const url = await base44.connectors.connectAppUser(connectorId);
      const popup = window.open(url, '_blank', 'width=600,height=700,scrollbars=yes');
      const timer = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(timer);
          setBusy(false);
          if (onChanged) onChanged();
        }
      }, 500);
    } catch {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      await base44.connectors.disconnectAppUser(connectorId);
    } catch { /* ignore */ }
    setBusy(false);
    if (onChanged) onChanged();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-2.5 py-1 rounded-full transition-colors"
          title="ניהול חשבון Gmail"
        >
          <Mail className="w-3.5 h-3.5" />
          <span dir="ltr" className="font-medium">{gmailEmail}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="end" dir="rtl">
        <div className="px-2 py-1.5 border-b border-slate-100 mb-1">
          <p className="text-sm font-bold text-slate-800">חשבון Gmail מחובר</p>
          <p className="text-xs text-green-600 mt-0.5" dir="ltr" style={{ textAlign: 'right' }}>{gmailEmail}</p>
        </div>
        <button
          onClick={handleReconnect}
          disabled={busy}
          className="w-full flex items-center gap-2 p-2 rounded-lg text-right text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          חבר מחדש / החלף חשבון
        </button>
        <button
          onClick={handleDisconnect}
          disabled={busy}
          className="w-full flex items-center gap-2 p-2 rounded-lg text-right text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          <Unplug className="w-4 h-4" />
          נתק חשבון Gmail
        </button>
        <p className="text-xs text-slate-400 px-2 pt-1 leading-relaxed">
          לאחר ניתוק יידרש חיבור מחדש כדי לשלוח מיילים. הטיוטה נשמרת אוטומטית.
        </p>
      </PopoverContent>
    </Popover>
  );
}