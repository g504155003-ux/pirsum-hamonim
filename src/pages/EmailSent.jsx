import React, { useEffect, useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Send, Loader2, CheckCircle2, XCircle, FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EmailDesignerBackButton from '@/components/email-designer/EmailDesignerBackButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function EmailSent() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewHtml, setViewHtml] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await base44.entities.SentEmail.list('-sent_at', 200);
      setItems(list || []);
    } catch { toast.error('שגיאה בטעינת היסטוריה'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const statusBadge = (s) => {
    if (s === 'test') return <span className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-xs"><FlaskConical className="w-3 h-3" /> בדיקה</span>;
    if (s === 'error') return <span className="flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded-full text-xs"><XCircle className="w-3 h-3" /> שגיאה</span>;
    return <span className="flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-xs"><CheckCircle2 className="w-3 h-3" /> נשלח</span>;
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6" dir="rtl">
      <div className="mb-4">
        <EmailDesignerBackButton />
      </div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Send className="w-6 h-6 text-teal-600" /> נשלחו
        </h1>
        <p className="text-sm text-slate-500 mt-1">היסטוריית המיילים שנשלחו דרך החשבון האישי שלך.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <Send className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>לא נשלחו מיילים עדיין.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {items.map((m, i) => (
            <div key={m.id} className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-4 ${i % 2 ? 'bg-slate-50/50' : ''}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-900 truncate">{m.subject || '—'}</span>
                  {statusBadge(m.status)}
                </div>
                <p className="text-xs text-slate-500 mt-1" dir="ltr">אל: {(m.recipients || []).join(', ') || '—'}</p>
                {m.error_message && <p className="text-xs text-red-600 mt-0.5">{m.error_message}</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 whitespace-nowrap">{m.sent_at ? new Date(m.sent_at).toLocaleString('he-IL') : ''}</span>
                {m.html_content && (
                  <Button size="sm" variant="outline" onClick={() => setViewHtml(m)}>צפייה</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!viewHtml} onOpenChange={(o) => !o && setViewHtml(null)}>
        <DialogContent className="max-w-4xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-right">{viewHtml?.subject || 'מייל'}</DialogTitle>
          </DialogHeader>
          <iframe
            title="sent-email"
            srcDoc={viewHtml?.html_content || ''}
            className="w-full bg-white rounded-lg border border-slate-200"
            style={{ height: '60vh', direction: 'rtl' }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}