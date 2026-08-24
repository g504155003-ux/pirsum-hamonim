import React, { useEffect, useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Send, Loader2, CheckCircle2, XCircle, FlaskConical, Eye, MailOpen, MousePointerClick } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EmailDesignerBackButton from '@/components/email-designer/EmailDesignerBackButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function EmailSent() {
  const [items, setItems] = useState([]);
  const [opensMap, setOpensMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [viewHtml, setViewHtml] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, opens] = await Promise.all([
        base44.entities.SentEmail.list('-sent_at', 200),
        base44.entities.EmailOpen.filter({ source_type: 'sent_email' }).catch(() => []),
      ]);
      setItems(list || []);
      const map = {};
      (opens || []).forEach((o) => {
        const key = o.source_id;
        if (!key) return;
        if (!map[key]) map[key] = { total: 0, openers: [], clicks: 0, clickers: [] };
        map[key].total += o.open_count || 0;
        if ((o.open_count || 0) > 0) {
          map[key].openers.push({ email: o.recipient_email, count: o.open_count || 0, last: o.last_opened_at });
        }
        map[key].clicks += o.click_count || 0;
        if ((o.click_count || 0) > 0) {
          map[key].clickers.push({ email: o.recipient_email, count: o.click_count || 0, last: o.last_clicked_at });
        }
      });
      setOpensMap(map);
    } catch { toast.error('שגיאה בטעינת היסטוריה'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const statusBadge = (s) => {
    if (s === 'test') return <span className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-xs"><FlaskConical className="w-3 h-3" /> בדיקה</span>;
    if (s === 'error') return <span className="flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded-full text-xs"><XCircle className="w-3 h-3" /> שגיאה</span>;
    return <span className="flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-xs"><CheckCircle2 className="w-3 h-3" /> נשלח</span>;
  };

  const totalOpens = Object.values(opensMap).reduce((s, o) => s + (o.total || 0), 0);
  const totalClicks = Object.values(opensMap).reduce((s, o) => s + (o.clicks || 0), 0);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6" dir="rtl">
      <div className="mb-4">
        <EmailDesignerBackButton />
      </div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-6 h-6 text-teal-600" /> נשלחו
          </h1>
          <p className="text-sm text-slate-500 mt-1">היסטוריית המיילים שנשלחו דרך החשבון האישי שלך.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-teal-50 border border-teal-200 rounded-xl px-4 py-2">
            <MailOpen className="w-5 h-5 text-teal-600" />
            <div className="text-right">
              <div className="text-xs text-teal-600 font-medium">סה"כ פתיחות</div>
              <div className="text-lg font-black text-teal-700 leading-none">{totalOpens}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2">
            <MousePointerClick className="w-5 h-5 text-indigo-600" />
            <div className="text-right">
              <div className="text-xs text-indigo-600 font-medium">סה"כ קליקים</div>
              <div className="text-lg font-black text-indigo-700 leading-none">{totalClicks}</div>
            </div>
          </div>
        </div>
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
          {items.map((m, i) => {
            const opens = opensMap[m.id] || { total: 0, openers: [], clicks: 0, clickers: [] };
            return (
              <div key={m.id} className={`p-4 ${i % 2 ? 'bg-slate-50/50' : ''} border-b border-slate-100 last:border-0`}>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 truncate">{m.subject || '—'}</span>
                      {statusBadge(m.status)}
                    </div>
                    <p className="text-xs text-slate-500 mt-1" dir="ltr">אל: {(m.recipients || []).join(', ') || '—'}</p>
                    {m.error_message && <p className="text-xs text-red-600 mt-0.5">{m.error_message}</p>}
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-xs text-slate-400 whitespace-nowrap">{m.sent_at ? new Date(m.sent_at).toLocaleString('he-IL') : ''}</span>
                    {m.html_content && (
                      <Button size="sm" variant="outline" onClick={() => setViewHtml(m)}>צפייה</Button>
                    )}
                  </div>
                </div>
                {/* נתוני פתיחות */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${opens.total > 0 ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}>
                    <Eye className="w-3.5 h-3.5" />
                    {opens.total > 0 ? `נפתח ${opens.total} פעמים · ${opens.openers.length} נמענים` : 'טרם נפתח'}
                  </span>
                  {opens.clicks > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      {opens.clicks} קליקים · {opens.clickers.length} נמענים
                    </span>
                  )}
                </div>
                {opens.openers.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {opens.openers.map((o, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 text-xs bg-white border border-slate-200 rounded-full px-2 py-0.5" dir="ltr">
                        <MailOpen className="w-3 h-3 text-teal-500" />
                        <span className="text-slate-700">{o.email}</span>
                        <span className="text-teal-600 font-bold">{o.count}×</span>
                      </span>
                    ))}
                  </div>
                )}
                {opens.clickers.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {opens.clickers.map((o, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 text-xs bg-white border border-indigo-200 rounded-full px-2 py-0.5" dir="ltr">
                        <MousePointerClick className="w-3 h-3 text-indigo-500" />
                        <span className="text-slate-700">{o.email}</span>
                        <span className="text-indigo-600 font-bold">{o.count}×</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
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