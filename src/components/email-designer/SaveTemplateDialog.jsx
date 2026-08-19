import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export default function SaveTemplateDialog({ open, onClose, onSave, defaultName, defaultSubject }) {
  const [name, setName] = React.useState(defaultName || '');
  const [subject, setSubject] = React.useState(defaultSubject || '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (open) { setName(defaultName || ''); setSubject(defaultSubject || ''); setError(''); }
  }, [open, defaultName, defaultSubject]);

  const handleSave = async () => {
    setError('');
    if (!name.trim()) { setError('נא להזין שם לתבנית'); return; }
    setSaving(true);
    try {
      await onSave({ template_name: name.trim(), subject: subject.trim() });
      onClose();
    } catch (e) {
      setError(e?.message || 'השמירה נכשלה');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">שמירה כתבנית</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-semibold text-slate-700">שם התבנית</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="לדוגמה: מבצע חורף" className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700">נושא ברירת מחדל</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="נושא המייל" className="mt-1" />
          </div>
          {error && <div className="text-red-600 text-sm font-semibold">{error}</div>}
        </div>
        <DialogFooter className="flex-row-reverse gap-2">
          <Button onClick={handleSave} disabled={saving} className="gap-2 bg-teal-600 hover:bg-teal-700">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> שומר...</> : 'שמור תבנית'}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={saving}>ביטול</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}