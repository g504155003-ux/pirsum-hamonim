import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Loader2, X, Plus, Users, Search, User } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import GmailRecipientPicker from './GmailRecipientPicker';
import GmailReconnectPrompt from '@/components/dashboard/GmailReconnectPrompt';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SendEmailDialog({ open, onClose, onSend, senderEmail, defaultSubject, mode, onGmailReconnected }) {
  // mode: 'send' | 'test'
  const [subject, setSubject] = useState(defaultSubject || '');
  const [to, setTo] = useState(['']);
  const [cc, setCc] = useState([]);
  const [bcc, setBcc] = useState([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactsLoaded, setContactsLoaded] = useState(false);
  const [contactQuery, setContactQuery] = useState('');
  const [recipientNames, setRecipientNames] = useState({}); // email -> name
  const [insufficientScopes, setInsufficientScopes] = useState(false);

  React.useEffect(() => {
    if (open) {
      setSubject(defaultSubject || '');
      setTo(['']);
      setCc([]);
      setBcc([]);
      setError('');
      setRecipientNames({});
      setInsufficientScopes(false);
    }
  }, [open, defaultSubject]);

  // טעינת אנשי הקשר השמורים של המשתמש (פעם אחת)
  useEffect(() => {
    if (contactsLoaded) return;
    base44.entities.EmailContact.list('-updated_date', 500)
      .then((res) => { setContacts(res || []); })
      .catch(() => { setContacts([]); })
      .finally(() => setContactsLoaded(true));
  }, [contactsLoaded]);

  const addEmailTo = (email, targetArr, setArr, name) => {
    const clean = email.trim().toLowerCase();
    const existing = [...to, ...cc, ...bcc].map((e) => e.trim().toLowerCase()).filter(Boolean);
    if (existing.includes(clean)) return; // מניעת כפילויות
    if (name) setRecipientNames((prev) => ({ ...prev, [clean]: name }));
    if (targetArr.length === 1 && targetArr[0] === '') {
      setArr([email.trim()]);
    } else {
      setArr([...targetArr, email.trim()]);
    }
  };

  const addContactTo = (c, targetArr, setArr) => addEmailTo(c.email, targetArr, setArr, c.name);

  const addManyContactsTo = (list, targetArr, setArr) => {
    const existing = new Set([...to, ...cc, ...bcc].map((e) => e.trim().toLowerCase()).filter(Boolean));
    const names = {};
    const fresh = [];
    list.forEach((c) => {
      const clean = (c.email || '').trim().toLowerCase();
      if (!clean || existing.has(clean) || fresh.some((x) => x.toLowerCase() === clean)) return;
      if (c.name) names[clean] = c.name;
      fresh.push(c.email.trim());
    });
    if (fresh.length === 0) return;
    setRecipientNames((prev) => ({ ...prev, ...names }));
    if (targetArr.length === 1 && targetArr[0] === '') {
      setArr(fresh);
    } else {
      setArr([...targetArr, ...fresh]);
    }
  };

  const clearAllRecipients = () => {
    setTo(['']);
    setCc([]);
    setBcc([]);
    setRecipientNames({});
  };

  const filteredContacts = contacts.filter((c) => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return true;
    return (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  });

  const groups = useMemo(() => {
    const set = new Set();
    contacts.forEach((c) => (c.groups || []).forEach((g) => set.add(g)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'he'));
  }, [contacts]);

  const addGroupToRecipients = (group) => {
    const emails = contacts
      .filter((c) => (c.groups || []).includes(group))
      .map((c) => c.email);
    const existing = new Set([...to, ...cc, ...bcc].map((e) => e.trim().toLowerCase()).filter(Boolean));
    const fresh = emails.filter((e) => !existing.has(e.trim().toLowerCase()));
    if (fresh.length === 0) return;
    if (to.length === 1 && to[0] === '') {
      setTo(fresh);
    } else {
      setTo([...to, ...fresh]);
    }
  };

  const ContactPicker = ({ arr, setArr, label }) => (
    <div className="mt-2">
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={!contactsLoaded || contacts.length === 0}
            className="flex items-center gap-1 text-teal-600 text-sm font-medium hover:text-teal-700 disabled:text-slate-300 disabled:cursor-not-allowed"
          >
            <Users className="w-4 h-4" /> בחר מתוך אנשי הקשר השמורים
            {contacts.length > 0 && <span className="text-xs text-slate-400">({contacts.length})</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-2" align="start" sideOffset={4}>
          <div className="relative mb-2">
            <Search className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={contactQuery}
              onChange={(e) => setContactQuery(e.target.value)}
              placeholder="חיפוש איש קשר"
              className="pr-8 h-8 text-sm"
            />
          </div>
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {filteredContacts.length === 0 ? (
              <div className="text-center text-sm text-slate-400 py-4">אין תוצאות</div>
            ) : filteredContacts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => addContactTo(c, arr, setArr)}
                className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-teal-50 text-right transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {(c.name || c.email).charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  {c.name && <div className="text-sm font-medium text-slate-800 truncate">{c.name}</div>}
                  <div className="text-xs text-slate-500 truncate" dir="ltr">{c.email}</div>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100">
            <a
              href="/EmailContacts"
              className="text-xs text-teal-600 hover:underline"
            >
              ניהול אנשי הקשר ←
            </a>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );

  const updateAt = (arr, setArr, i, val) => {
    const next = [...arr];
    next[i] = val;
    setArr(next);
  };
  const addRow = (arr, setArr) => setArr([...arr, '']);
  const removeRow = (arr, setArr, i) => setArr(arr.filter((_, idx) => idx !== i));

  const validate = () => {
    setError('');
    if (!subject.trim()) { setError('נא להזין נושא'); return false; }
    const clean = (arr) => arr.map((e) => e.trim()).filter(Boolean);
    const toClean = clean(to);
    if (mode !== 'test' && toClean.length === 0) { setError('נא להזין לפחות נמען אחד'); return false; }
    const all = [...toClean, ...clean(cc), ...clean(bcc)];
    for (const e of all) {
      if (!EMAIL_RE.test(e)) { setError('כתובת לא תקינה: ' + e); return false; }
    }
    return true;
  };

  const handleSend = async () => {
    if (!validate()) return;
    setSending(true);
    try {
      const payload = {
        subject: subject.trim(),
        to: to.map((e) => e.trim()).filter(Boolean),
        cc: cc.map((e) => e.trim()).filter(Boolean),
        bcc: bcc.map((e) => e.trim()).filter(Boolean),
        is_test: mode === 'test',
      };
      await onSend(payload);
      onClose();
    } catch (e) {
      if (e?.code === 'insufficient_scopes' || /GMAIL_INSUFFICIENT_SCOPES/i.test(e?.message || '')) {
        setInsufficientScopes(true);
        setError('');
      } else {
        setError(e?.message || 'השליחה נכשלה');
      }
    } finally {
      setSending(false);
    }
  };

  const renderRows = (arr, setArr, label, key, isFirst = false) => (
    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-700">{label}</label>
      {arr.map((val, i) => {
        const name = val ? recipientNames[val.trim().toLowerCase()] : null;
        return (
          <div key={key + i} className="flex items-center gap-2">
            <Input
              type="email"
              value={val}
              onChange={(e) => updateAt(arr, setArr, i, e.target.value)}
              placeholder="כתובת מייל"
              className="flex-1"
              dir="ltr"
            />
            {name && (
              <span className="flex items-center gap-1 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-md px-2 py-1 whitespace-nowrap max-w-[40%] truncate">
                <User className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{name}</span>
              </span>
            )}
            {arr.length > 1 && (
              <button onClick={() => removeRow(arr, setArr, i)} className="p-2 text-slate-400 hover:text-red-500">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
      <button onClick={() => addRow(arr, setArr)} className="flex items-center gap-1 text-teal-600 text-sm font-semibold hover:text-teal-700">
        <Plus className="w-4 h-4" /> הוסף עוד
      </button>
      {isFirst && <ContactPicker arr={arr} setArr={setArr} label={label} />}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">{mode === 'test' ? 'שליחת מייל בדיקה' : 'שליחת מייל'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-600" dir="rtl">
            <div><span className="font-semibold">מאת:</span> <span dir="ltr">{senderEmail || '—'}</span></div>
            {mode === 'test' && (
              <div className="mt-1 text-amber-600">המייל יישלח לכתובת ה-Gmail המחוברת שלך בלבד.</div>
            )}
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700">נושא</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="נושא המייל" className="mt-1" />
          </div>
          {mode === 'test' ? (
            <div className="text-sm text-slate-500">הנמען יהיה כתובת ה-Gmail שלך: <span dir="ltr" className="font-semibold">{senderEmail}</span></div>
          ) : (
            <>
              <GmailRecipientPicker
                existingEmails={[...to, ...cc, ...bcc]}
                onPick={(c) => addContactTo(c, to, setTo)}
                onPickMany={(list) => addManyContactsTo(list, to, setTo)}
                onClearAll={clearAllRecipients}
              />
              {groups.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">הוסף לפי קבוצה:</span>
                  {groups.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => addGroupToRecipients(g)}
                      className="text-xs px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-colors"
                    >
                      {g} ({contacts.filter((c) => (c.groups || []).includes(g)).length})
                    </button>
                  ))}
                </div>
              )}
              {renderRows(to, setTo, 'אל', 'to', true)}
              {renderRows(cc, setCc, 'עותק (cc)', 'cc')}
              {renderRows(bcc, setBcc, 'עותק מוסתר (bcc)', 'bcc')}
            </>
          )}
          {error && <div className="text-red-600 text-sm font-semibold">{error}</div>}
          {insufficientScopes && (
            <GmailReconnectPrompt
              message="חיבור ה-Gmail שלך אינו כולל הרשאת שליחת מיילים. יש לחבר מחדש כדי לאשר שליחה, ולאחר מכן ניתן יהיה לשלוח שוב."
              onReconnected={() => { setInsufficientScopes(false); if (onGmailReconnected) onGmailReconnected(); }}
            />
          )}
        </div>
        <DialogFooter className="flex-row-reverse gap-2">
          <Button onClick={handleSend} disabled={sending} className="gap-2 bg-teal-600 hover:bg-teal-700">
            {sending ? <><Loader2 className="w-4 h-4 animate-spin" /> שולח...</> : mode === 'test' ? 'שלח בדיקה' : 'שלח עכשיו'}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={sending}>ביטול</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}