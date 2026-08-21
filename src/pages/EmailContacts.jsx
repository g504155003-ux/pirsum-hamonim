import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import EmailDesignerBackButton from '@/components/email-designer/EmailDesignerBackButton';
import GmailContactsImportDialog from '@/components/email-contacts/GmailContactsImportDialog';
import { Users, Plus, Trash2, Upload, Search, Loader2, ChevronDown, Check, Lock, LogIn, Mail } from 'lucide-react';
import { toast } from 'sonner';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [gmailImportOpen, setGmailImportOpen] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    base44.auth.me()
      .then((u) => { setUser(u); return load(); })
      .catch(() => { setUser(null); setLoading(false); })
      .finally(() => setAuthChecking(false));
  }, []);

  const requireAuth = (action) => {
    if (!user) {
      toast.error('כדי לצפות ולהוסיף אנשי קשר יש להתחבר תחילה');
      base44.auth.redirectToLogin(window.location.href);
      return;
    }
    action();
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.EmailContact.list('-updated_date', 500);
      setContacts(res || []);
    } catch {
      toast.error('טעינת אנשי הקשר נכשלה');
    } finally {
      setLoading(false);
    }
  };

  const filtered = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  });

  const handleDelete = async (id) => {
    if (!confirm('למחוק איש קשר זה?')) return;
    try {
      await base44.entities.EmailContact.delete(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      toast.success('איש הקשר נמחק');
    } catch {
      toast.error('המחיקה נכשלה');
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    parseAndImport(text);
    e.target.value = '';
  };

  const parseAndImport = async (text) => {
    const lines = text
      .split(/[\n,;]/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = [];
    for (const line of lines) {
      const m = line.match(/^(.*?)\s*<([^>]+)>\s*$/);
      if (m) {
        parsed.push({ name: m[1].trim(), email: m[2].trim() });
      } else if (EMAIL_RE.test(line)) {
        parsed.push({ name: '', email: line });
      }
    }
    if (parsed.length === 0) {
      toast.error('לא נמצאו כתובות מייל תקינות');
      return;
    }
    try {
      await base44.entities.EmailContact.bulkCreate(parsed);
      toast.success(`יובאו ${parsed.length} אנשי קשר`);
      setImportOpen(false);
      load();
    } catch {
      toast.error('הייבוא נכשל');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6" dir="rtl">
      <div className="mb-4">
        <EmailDesignerBackButton />
      </div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-600" /> אנשי הקשר שלי
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            רשימת תפוצה אישית השמורה עבורך וזמינה לבחירה בעת שליחת מיילים ממעצב המיילים.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="file"
            accept=".csv,.txt"
            ref={fileRef}
            onChange={handleFile}
            className="hidden"
          />
          {user?.role === 'admin' && (
            <Button
              variant="outline"
              onClick={() => requireAuth(() => setGmailImportOpen(true))}
              className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              <Mail className="w-4 h-4" /> ייבוא מ-Google
            </Button>
          )}
          <Button variant="outline" onClick={() => requireAuth(() => fileRef.current?.click())} className="gap-2">
            <Upload className="w-4 h-4" /> ייבוא קובץ
          </Button>
          <Button variant="outline" onClick={() => requireAuth(() => setImportOpen(true))} className="gap-2">
            <Upload className="w-4 h-4" /> הדבקת רשימה
          </Button>
          <Button onClick={() => requireAuth(() => setAddOpen(true))} className="gap-2 bg-teal-600 hover:bg-teal-700">
            <Plus className="w-4 h-4" /> הוסף איש קשר
          </Button>
        </div>
      </div>

      {!authChecking && !user && (
        <div className="mb-5 bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-amber-800">נדרשת התחברות</p>
            <p className="text-sm text-amber-700">כדי לצפות באנשי הקשר שלך ולהוסיף חדשים, יש להתחבר לחשבון שלך תחילה.</p>
          </div>
          <Button
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
            className="bg-amber-600 hover:bg-amber-700 gap-2"
          >
            <LogIn className="w-4 h-4" /> התחבר
          </Button>
        </div>
      )}

      {user && (
        <>
          <div className="relative mb-4">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לפי שם או כתובת מייל"
              className="pr-9"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-12 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Users className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p className="font-medium">אין אנשי קשר עדיין</p>
              <p className="text-sm text-slate-400">הוסף אנשי קשר ידנית או ייבא רשימה קיימת.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {filtered.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3 hover:bg-slate-50">
                  <div className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {(c.name || c.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    {c.name && <div className="font-semibold text-slate-800 truncate">{c.name}</div>}
                    <div className="text-sm text-slate-500 truncate" dir="ltr">{c.email}</div>
                  </div>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="מחיקה"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <AddContactDialog open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImport={parseAndImport} />
      <GmailContactsImportDialog
        open={gmailImportOpen}
        onClose={() => setGmailImportOpen(false)}
        existingEmails={contacts.map((c) => c.email)}
        onImported={load}
      />
    </div>
  );
}

function AddContactDialog({ open, onClose, onSaved }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setName(''); setEmail(''); }
  }, [open]);

  const handleSave = async () => {
    if (!EMAIL_RE.test(email.trim())) { toast.error('כתובת מייל לא תקינה'); return; }
    setSaving(true);
    try {
      await base44.entities.EmailContact.create({ name: name.trim(), email: email.trim() });
      toast.success('איש הקשר נוסף');
      onSaved();
    } catch {
      toast.error('השמירה נכשלה');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">הוספת איש קשר</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-semibold text-slate-700">שם (אופציונלי)</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="שם מלא" className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700">כתובת מייל</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="כתובת מייל" dir="ltr" className="mt-1" />
          </div>
        </div>
        <DialogFooter className="flex-row-reverse gap-2">
          <Button onClick={handleSave} disabled={saving} className="gap-2 bg-teal-600 hover:bg-teal-700">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> שומר...</> : 'שמור'}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={saving}>ביטול</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ImportDialog({ open, onClose, onImport }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) setText(''); }, [open]);

  const handleImport = async () => {
    if (!text.trim()) { toast.error('נא להדביק רשימה'); return; }
    setBusy(true);
    try { await onImport(text); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">ייבוא רשימת אנשי קשר</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <p className="text-sm text-slate-500">
            הדבק כתובות מייל מופרדות בפסיק, נקודה-פסיק או שורה חדשה. ניתן להשתמש בפורמט <span dir="ltr" className="font-mono">שם &lt;email@domain.com&gt;</span>.
          </p>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            dir="ltr"
            placeholder={'name1@example.com\nשם <name2@example.com>\nname3@example.com'}
          />
        </div>
        <DialogFooter className="flex-row-reverse gap-2">
          <Button onClick={handleImport} disabled={busy} className="gap-2 bg-teal-600 hover:bg-teal-700">
            {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> מייבא...</> : 'ייבא'}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>ביטול</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}