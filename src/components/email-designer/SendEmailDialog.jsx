import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, X, Plus } from 'lucide-react';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SendEmailDialog({ open, onClose, onSend, senderEmail, defaultSubject, mode }) {
  // mode: 'send' | 'test'
  const [subject, setSubject] = useState(defaultSubject || '');
  const [to, setTo] = useState(['']);
  const [cc, setCc] = useState([]);
  const [bcc, setBcc] = useState([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  React.useEffect(() => {
    if (open) {
      setSubject(defaultSubject || '');
      setTo(['']);
      setCc([]);
      setBcc([]);
      setError('');
    }
  }, [open, defaultSubject]);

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
      setError(e?.message || 'השליחה נכשלה');
    } finally {
      setSending(false);
    }
  };

  const renderRows = (arr, setArr, label, key) => (
    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-700">{label}</label>
      {arr.map((val, i) => (
        <div key={key + i} className="flex items-center gap-2">
          <Input
            type="email"
            value={val}
            onChange={(e) => updateAt(arr, setArr, i, e.target.value)}
            placeholder="כתובת מייל"
            className="flex-1"
            dir="ltr"
          />
          {arr.length > 1 && (
            <button onClick={() => removeRow(arr, setArr, i)} className="p-2 text-slate-400 hover:text-red-500">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
      <button onClick={() => addRow(arr, setArr)} className="flex items-center gap-1 text-teal-600 text-sm font-semibold hover:text-teal-700">
        <Plus className="w-4 h-4" /> הוסף עוד
      </button>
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
              {renderRows(to, setTo, 'אל', 'to')}
              {renderRows(cc, setCc, 'עותק (cc)', 'cc')}
              {renderRows(bcc, setBcc, 'עותק מוסתר (bcc)', 'bcc')}
            </>
          )}
          {error && <div className="text-red-600 text-sm font-semibold">{error}</div>}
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