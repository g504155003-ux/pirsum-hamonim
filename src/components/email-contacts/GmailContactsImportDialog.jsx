import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { getGmailContacts } from '@/functions/getGmailContacts';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Search, Check, CheckCheck, AlertCircle, Mail, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const CONNECTOR_ID = '6a88048fcc2a2d029def3544';

export default function GmailContactsImportDialog({ open, onClose, existingEmails = [], onImported }) {
  const [status, setStatus] = useState('idle'); // idle | loading | not_connected | ready | importing
  const [contacts, setContacts] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const existingSet = new Set((existingEmails || []).map((e) => (e || '').trim().toLowerCase()));

  const fetchContacts = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const res = await getGmailContacts({});
      const data = res?.data || {};
      if (data.error === 'not_connected') {
        setStatus('not_connected');
        return;
      }
      if (!res || data.error) {
        setStatus('not_connected');
        return;
      }
      const list = data.contacts || [];
      // סימון אוטומטי של כל מי שלא כבר קיים ברשימה
      const initial = new Set();
      for (const c of list) {
        const e = (c.email || '').toLowerCase();
        if (e && !existingSet.has(e)) initial.add(e);
      }
      setContacts(list);
      setSelected(initial);
      setStatus('ready');
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'טעינת אנשי הקשר נכשלה';
      if (msg === 'not_connected' || msg.includes('not connected') || err?.response?.status === 401) {
        setStatus('not_connected');
      } else {
        setError(msg);
        setStatus('idle');
        toast.error(msg);
      }
    }
  }, [existingEmails.length]);

  useEffect(() => {
    if (open) {
      setContacts([]);
      setSelected(new Set());
      setQuery('');
      fetchContacts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleConnect = async () => {
    try {
      const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
      if (!url) { toast.error('לא התקבלה כתובת חיבור'); return; }
      const popup = window.open(url, '_blank');
      const timer = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(timer);
          fetchContacts();
        }
      }, 600);
    } catch (err) {
      toast.error('פתיחת חלון החיבור נכשלה');
    }
  };

  const toggle = (email) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  };

  const selectAll = () => {
    setSelected(new Set(filtered.map((c) => c.email)));
  };

  const clearAll = () => setSelected(new Set());

  const filtered = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  });

  const selectedCount = selected.size;
  const newCount = contacts.filter((c) => !existingSet.has(c.email.toLowerCase())).length;
  const duplicateCount = contacts.length - newCount;

  const handleImport = async () => {
    const toCreate = contacts.filter((c) => selected.has(c.email));
    if (toCreate.length === 0) { toast.error('לא נבחרו אנשי קשר להוספה'); return; }
    setStatus('importing');
    try {
      await base44.entities.EmailContact.bulkCreate(
        toCreate.map((c) => ({ name: c.name || '', email: c.email }))
      );
      toast.success(`התווספו ${toCreate.length} אנשי קשר מ-Google`);
      onImported?.();
      onClose();
    } catch (err) {
      toast.error('הוספת אנשי הקשר נכשלה');
      setStatus('ready');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-600" /> ייבוא אנשי קשר מ-Google
          </DialogTitle>
        </DialogHeader>

        {status === 'loading' && (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p>טוען את אנשי הקשר שלך מ-Google...</p>
          </div>
        )}

        {status === 'not_connected' && (
          <div className="text-center py-6 space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center">
              <Mail className="w-7 h-7 text-blue-600" />
            </div>
            <p className="text-slate-600">
              כדי לייבא אנשי קשר יש לאשר גישת קריאה לאנשי הקשר שלך ב-Google.
              הגישה היא לקריאה בלבד — המערכת לא תשנה או תמחק אנשי קשר בחשבונך.
            </p>
            <Button onClick={handleConnect} className="gap-2 bg-blue-600 hover:bg-blue-700">
              <Mail className="w-4 h-4" /> חיבור אנשי קשר מ-Google
            </Button>
            <div className="flex items-start gap-2 text-xs text-slate-400 bg-slate-50 rounded-lg p-3 text-right">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>החיבור נעשה ישירות מול Google. לאחר האישור, סגור את החלון שנפתח והרשימה תיטען אוטומטית.</span>
            </div>
          </div>
        )}

        {status === 'ready' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
              <span>
                נמצאו <b className="text-slate-700">{contacts.length}</b> אנשי קשר
                {duplicateCount > 0 && <span className="text-slate-400"> ({newCount} חדשים, {duplicateCount} כבר קיימים)</span>}
              </span>
              <div className="flex items-center gap-2">
                <button onClick={selectAll} className="text-blue-600 hover:underline flex items-center gap-1">
                  <CheckCheck className="w-3.5 h-3.5" /> בחר הכל
                </button>
                <span className="text-slate-300">|</span>
                <button onClick={clearAll} className="text-slate-500 hover:underline">נקה בחירה</button>
                <button onClick={fetchContacts} className="text-slate-500 hover:underline flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5" /> רענן
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="חיפוש באנשי הקשר מ-Google"
                className="pr-9"
              />
            </div>

            <div className="border border-slate-200 rounded-xl max-h-[44vh] overflow-y-auto divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">לא נמצאו תוצאות</div>
              ) : filtered.map((c) => {
                const isExisting = existingSet.has(c.email.toLowerCase());
                const isSelected = selected.has(c.email);
                return (
                  <label
                    key={c.email}
                    className={`flex items-center gap-3 p-2.5 cursor-pointer hover:bg-slate-50 ${isExisting ? 'opacity-60' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggle(c.email)}
                      disabled={isExisting}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {(c.name || c.email).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      {c.name && <div className="font-semibold text-slate-800 truncate">{c.name}</div>}
                      <div className="text-sm text-slate-500 truncate" dir="ltr">{c.email}</div>
                    </div>
                    {isExisting && <span className="text-xs text-slate-400">קיים</span>}
                  </label>
                );
              })}
            </div>
            {selectedCount > 0 && (
              <p className="text-sm text-blue-700">נבחרו {selectedCount} להוספה</p>
            )}
          </div>
        )}

        {status === 'importing' && (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p>מוסיף אנשי קשר...</p>
          </div>
        )}

        {error && status === 'idle' && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <DialogFooter className="flex-row-reverse gap-2">
          {status === 'ready' && (
            <Button
              onClick={handleImport}
              disabled={selectedCount === 0}
              className="gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <Check className="w-4 h-4" /> הוסף {selectedCount > 0 ? selectedCount : ''} אנשי קשר
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>סגור</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}