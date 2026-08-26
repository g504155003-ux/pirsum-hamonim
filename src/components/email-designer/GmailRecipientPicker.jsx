import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { getGmailContacts } from '@/functions/getGmailContacts';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Mail, Search, AlertCircle, Check, CheckCheck, X } from 'lucide-react';
import { toast } from 'sonner';

const CONNECTOR_ID = '6a88048fcc2a2d029def3544';

// בורר אנשי קשר ישירות מחשבון ה-Gmail של המשתמש.
// מוסיף את הכתובות שנבחרו ישירות לרשימת הנמענים (מבלי לשמור בישות EmailContact).
export default function GmailRecipientPicker({ existingEmails = [], onPick }) {
  const [status, setStatus] = useState('idle'); // idle | loading | not_connected | ready
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(new Set());

  const existingSet = new Set((existingEmails || []).map((e) => (e || '').trim().toLowerCase()).filter(Boolean));

  const toggle = (email) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email); else next.add(email);
      return next;
    });
  };

  const selectAll = () => {
    setSelected(new Set(filtered.filter((c) => !existingSet.has(c.email.toLowerCase())).map((c) => c.email)));
  };

  const clearAll = () => setSelected(new Set());

  const addSelected = () => {
    if (!onPick) { setOpen(false); return; }
    selected.forEach((email) => onPick(email));
    clearAll();
    setOpen(false);
  };

  const fetchContacts = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await getGmailContacts({});
      const data = res?.data || {};
      if (data.error === 'not_connected') { setStatus('not_connected'); return; }
      if (!res || data.error) { setStatus('not_connected'); return; }
      setContacts(data.contacts || []);
      setStatus('ready');
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'טעינת אנשי הקשר נכשלה';
      if (msg === 'not_connected' || msg.includes('not connected') || err?.response?.status === 401) {
        setStatus('not_connected');
      } else {
        setStatus('idle');
        toast.error(msg);
      }
    }
  }, []);

  useEffect(() => {
    if (open && status === 'idle') fetchContacts();
  }, [open, status, fetchContacts]);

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

  const filtered = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-full flex items-center gap-3 rounded-xl border-2 border-blue-200 bg-gradient-to-l from-blue-50 to-white px-4 py-3 text-right hover:from-blue-100 hover:border-blue-300 transition-all shadow-sm hover:shadow-md group"
        >
          <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 group-hover:bg-blue-700 transition-colors">
            <Mail className="w-5 h-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold text-blue-800">הוסף נמענים מחשבון ה-Gmail שלך</span>
            <span className="block text-xs text-blue-500">בחר אנשי קשר ישירות מ-Google בלחיצה אחת</span>
          </span>
          <Search className="w-4 h-4 text-blue-400 group-hover:text-blue-600" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" align="start" sideOffset={4}>
        {status === 'loading' && (
          <div className="flex items-center justify-center py-6 text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span className="text-sm">טוען מ-Google...</span>
          </div>
        )}

        {status === 'not_connected' && (
          <div className="text-center py-4 space-y-3">
            <p className="text-xs text-slate-500">
              כדי לייבא אנשי קשר יש לאשר גישת קריאה לאנשי הקשר ב-Google (קריאה בלבד).
            </p>
            <Button onClick={handleConnect} className="gap-2 bg-blue-600 hover:bg-blue-700 w-full" size="sm">
              <Mail className="w-4 h-4" /> חיבור אנשי קשר מ-Google
            </Button>
            <div className="flex items-start gap-1.5 text-[11px] text-slate-400 bg-slate-50 rounded-lg p-2 text-right">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <span>לאחר האישור, סגור את החלון שנפתח והרשימה תיטען אוטומטית.</span>
            </div>
          </div>
        )}

        {status === 'ready' && (
          <>
            <div className="relative mb-2">
              <Search className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="חיפוש באנשי הקשר מ-Google"
                className="pr-8 h-8 text-sm"
              />
            </div>
            <div className="flex items-center justify-between gap-2 mb-1 px-1">
              <div className="flex items-center gap-3">
                <button type="button" onClick={selectAll} className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1">
                  <CheckCheck className="w-3.5 h-3.5" /> בחר הכל
                </button>
                {selected.size > 0 && (
                  <button type="button" onClick={clearAll} className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 flex items-center gap-1">
                    <X className="w-3.5 h-3.5" /> נקה הכל
                  </button>
                )}
              </div>
              {selected.size > 0 && (
                <span className="text-[11px] text-slate-500">{selected.size} נבחרו</span>
              )}
            </div>
            <div className="max-h-56 overflow-y-auto space-y-0.5">
              {filtered.length === 0 ? (
                <div className="text-center text-sm text-slate-400 py-4">אין תוצאות</div>
              ) : filtered.map((c) => {
                const isExisting = existingSet.has(c.email.toLowerCase());
                const isSelected = selected.has(c.email);
                return (
                  <button
                    key={c.email}
                    type="button"
                    disabled={isExisting}
                    onClick={() => toggle(c.email)}
                    className={`w-full flex items-center gap-2 p-2 rounded-lg text-right transition-colors ${isExisting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-50'} ${isSelected ? 'bg-blue-50 ring-1 ring-blue-200' : ''}`}
                  >
                    <div className={`w-5 h-5 rounded-md flex-shrink-0 flex items-center justify-center border ${isExisting ? 'bg-slate-100 border-slate-200' : isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'}`}>
                      {isExisting ? <Check className="w-3.5 h-3.5 text-slate-400" /> : isSelected ? <Check className="w-3.5 h-3.5" /> : null}
                    </div>
                    <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                      {(c.name || c.email).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      {c.name && <div className="text-sm font-medium text-slate-800 truncate">{c.name}</div>}
                      <div className="text-xs text-slate-500 truncate" dir="ltr">{c.email}</div>
                    </div>
                    {isExisting && <span className="text-[11px] text-slate-400">נוסף</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">{contacts.length} אנשי קשר מ-Google</span>
              <Button onClick={addSelected} disabled={selected.size === 0} size="sm" className="bg-blue-600 hover:bg-blue-700 h-8 px-3">
                הוסף{selected.size > 0 ? ` (${selected.size})` : ''}
              </Button>
            </div>
          </>
        )}

        {status === 'idle' && (
          <div className="text-center py-4">
            <button onClick={fetchContacts} className="text-sm text-blue-600 hover:underline">
              טען אנשי קשר מ-Google
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}