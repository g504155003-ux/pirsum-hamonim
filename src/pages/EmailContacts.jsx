import React, { useState, useEffect, useRef, useMemo } from 'react';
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
import { Users, Plus, Trash2, Upload, Search, Loader2, Check, Lock, LogIn, Mail, Tag } from 'lucide-react';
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
  const [activeGroup, setActiveGroup] = useState(null);
  const [selected, setSelected] = useState([]);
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

  const groups = useMemo(() => {
    const set = new Set();
    contacts.forEach((c) => (c.groups || []).forEach((g) => set.add(g)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'he'));
  }, [contacts]);

  const filtered = useMemo(() => contacts.filter((c) => {
    if (activeGroup && !(c.groups || []).includes(activeGroup)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
  }), [contacts, activeGroup, query]);

  const countInGroup = (g) => contacts.filter((c) => (c.groups || []).includes(g)).length;

  const toggleContactGroup = async (contact, group) => {
    const current = contact.groups || [];
    const next = current.includes(group) ? current.filter((x) => x !== group) : [...current, group];
    try {
      await base44.entities.EmailContact.update(contact.id, { groups: next });
      setContacts((prev) => prev.map((c) => (c.id === contact.id ? { ...c, groups: next } : c)));
    } catch {
      toast.error('עדכון הקבוצה נכשל');
    }
  };

  const addContactToNewGroup = async (contact, groupName) => {
    const name = groupName.trim();
    if (!name) return;
    const current = contact.groups || [];
    if (current.includes(name)) return;
    const next = [...current, name];
    try {
      await base44.entities.EmailContact.update(contact.id, { groups: next });
      setContacts((prev) => prev.map((c) => (c.id === contact.id ? { ...c, groups: next } : c)));
    } catch {
      toast.error('עדכון הקבוצה נכשל');
    }
  };

  const assignSelectedToGroup = async (group) => {
    if (selected.length === 0 || !group) return;
    const targets = contacts.filter((c) => selected.includes(c.id));
    const updates = targets.map((c) => {
      const current = c.groups || [];
      return { id: c.id, groups: current.includes(group) ? current : [...current, group] };
    });
    try {
      await base44.entities.EmailContact.bulkUpdate(updates);
      setContacts((prev) => prev.map((c) => {
        const u = updates.find((x) => x.id === c.id);
        return u ? { ...c, groups: u.groups } : c;
      }));
      setSelected([]);
      toast.success(`שויכו ${updates.length} אנשי קשר לקבוצה "${group}"`);
    } catch {
      toast.error('השיוך נכשל');
    }
  };

  const toggleSelected = (id) => setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const allFilteredSelected = filtered.length > 0 && filtered.every((c) => selected.includes(c.id));
  const selectAllFiltered = () => {
    if (allFilteredSelected) setSelected([]);
    else setSelected(filtered.map((c) => c.id));
  };

  const handleDelete = async (id) => {
    if (!confirm('למחוק איש קשר זה?')) return;
    try {
      await base44.entities.EmailContact.delete(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      setSelected((prev) => prev.filter((x) => x !== id));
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

  const GroupAssign = ({ contact }) => {
    const [newName, setNewName] = useState('');
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            className={`p-2 rounded-lg transition-colors ${(contact.groups || []).length > 0 ? 'text-teal-600 bg-teal-50' : 'text-slate-400 hover:text-teal-600 hover:bg-teal-50'}`}
            title="ניהול קבוצות"
          >
            <Tag className="w-4 h-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2" align="start" sideOffset={4}>
          <div className="text-sm font-semibold text-slate-700 mb-2 px-1">קבוצות לאיש קשר זה</div>
          <div className="max-h-40 overflow-y-auto space-y-0.5">
            {groups.length === 0 ? (
              <div className="text-xs text-slate-400 px-1 py-2">אין קבוצות עדיין — צור אחת למטה.</div>
            ) : groups.map((g) => {
              const on = (contact.groups || []).includes(g);
              return (
                <button
                  key={g}
                  onClick={() => toggleContactGroup(contact, g)}
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-teal-50 text-right"
                >
                  <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${on ? 'bg-teal-600 border-teal-600 text-white' : 'border-slate-300'}`}>
                    {on && <Check className="w-3 h-3" />}
                  </div>
                  <span className="text-sm text-slate-700">{g}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex gap-1">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="שם קבוצה חדשה"
              className="h-8 text-sm"
              onKeyDown={(e) => { if (e.key === 'Enter') { addContactToNewGroup(contact, newName); setNewName(''); } }}
            />
            <Button
              size="sm"
              onClick={() => { addContactToNewGroup(contact, newName); setNewName(''); }}
              className="bg-teal-600 hover:bg-teal-700 h-8 px-2"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    );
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

          {groups.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={() => setActiveGroup(null)}
                className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${activeGroup === null ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
              >
                הכל ({contacts.length})
              </button>
              {groups.map((g) => (
                <button
                  key={g}
                  onClick={() => setActiveGroup((cur) => cur === g ? null : g)}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${activeGroup === g ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                >
                  {g} ({countInGroup(g)})
                </button>
              ))}
            </div>
          )}

          {selected.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 bg-teal-50 border border-teal-200 rounded-xl p-3">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={selectAllFiltered}
                className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-sm font-semibold text-teal-800">{selected.length} נבחרו</span>
              <select
                onChange={(e) => { if (e.target.value) assignSelectedToGroup(e.target.value); e.target.value = ''; }}
                className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
                defaultValue=""
              >
                <option value="" disabled>שייך לקבוצה...</option>
                {groups.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              <BulkNewGroupInput onAssign={assignSelectedToGroup} />
              <Button variant="ghost" size="sm" onClick={() => setSelected([])}>נקה</Button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Users className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p className="font-medium">{activeGroup ? `אין אנשי קשר בקבוצה "${activeGroup}"` : 'אין אנשי קשר עדיין'}</p>
              <p className="text-sm text-slate-400">{activeGroup ? 'שייך אנשי קשר לקבוצה זו או בחר קבוצה אחרת.' : 'הוסף אנשי קשר ידנית או ייבא רשימה קיימת.'}</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {filtered.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={selected.includes(c.id)}
                    onChange={() => toggleSelected(c.id)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <div className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {(c.name || c.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    {c.name && <div className="font-semibold text-slate-800 truncate">{c.name}</div>}
                    <div className="text-sm text-slate-500 truncate" dir="ltr">{c.email}</div>
                    {(c.groups || []).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(c.groups || []).map((g) => (
                          <button
                            key={g}
                            onClick={() => setActiveGroup(g)}
                            className="text-xs px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-100 hover:bg-teal-100"
                            title="סנן לפי קבוצה זו"
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <GroupAssign contact={c} />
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

      <AddContactDialog open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} existingGroups={groups} />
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

function BulkNewGroupInput({ onAssign }) {
  const [val, setVal] = useState('');
  return (
    <Input
      value={val}
      onChange={(e) => setVal(e.target.value)}
      placeholder="או צור קבוצה חדשה ושייך"
      className="h-8 text-sm flex-1 min-w-40"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && val.trim()) {
          onAssign(val.trim());
          setVal('');
        }
      }}
    />
  );
}

function AddContactDialog({ open, onClose, onSaved, existingGroups }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [groupsInput, setGroupsInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setName(''); setEmail(''); setGroupsInput(''); }
  }, [open]);

  const handleSave = async () => {
    if (!EMAIL_RE.test(email.trim())) { toast.error('כתובת מייל לא תקינה'); return; }
    const groups = groupsInput.split(',').map((g) => g.trim()).filter(Boolean);
    setSaving(true);
    try {
      await base44.entities.EmailContact.create({ name: name.trim(), email: email.trim(), groups });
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
          <div>
            <label className="text-sm font-semibold text-slate-700">קבוצות (מופרדות בפסיק, אופציונלי)</label>
            <Input value={groupsInput} onChange={(e) => setGroupsInput(e.target.value)} placeholder="לקוחות, ספקים..." className="mt-1" />
            {existingGroups.length > 0 && (
              <p className="text-xs text-slate-400 mt-1">קבוצות קיימות: {existingGroups.join(', ')}</p>
            )}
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