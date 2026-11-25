import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Plus, Pencil, Copy, Trash2, Send, Mail, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EmailDesignerBackButton from '@/components/email-designer/EmailDesignerBackButton';

export default function EmailTemplates() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await base44.entities.EmailTemplate.list('-updated_date', 200);
      setItems(list || []);
    } catch (e) { toast.error('שגיאה בטעינת תבניות'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!confirm('למחוק את התבנית?')) return;
    try { await base44.entities.EmailTemplate.delete(id); toast.success('התבנית נמחקה'); load(); }
    catch { toast.error('מחיקה נכשלה'); }
  };

  const handleDuplicate = async (tpl) => {
    try {
      await base44.entities.EmailTemplate.create({
        template_name: tpl.template_name + ' (עותק)',
        subject: tpl.subject || '',
        design_json: tpl.design_json,
        html_content: tpl.html_content,
        thumbnail: tpl.thumbnail,
      });
      toast.success('התבנית שוכפלה'); load();
    } catch { toast.error('שכפול נכשל'); }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6" dir="rtl">
      <div className="mb-4">
        <EmailDesignerBackButton />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-6 h-6 text-teal-600" /> התבניות שלי
          </h1>
          <p className="text-sm text-slate-500 mt-1">תבניות המיילים שיצרת — ניתן לערוך, לשכפל, למחוק או לשלוח.</p>
        </div>
        <Link to="/EmailDesigner?new=1">
          <Button className="gap-2 bg-teal-600 hover:bg-teal-700"><Plus className="w-4 h-4" /> מייל חדש</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <Mail className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>אין תבניות עדיין.</p>
          <Link to="/EmailDesigner?new=1"><Button className="mt-4 bg-teal-600 hover:bg-teal-700">צור מייל חדש</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
              <div
                className="bg-slate-50 border-b border-slate-100 overflow-hidden"
                dir="rtl"
                style={{ height: '150px' }}
              >
                <div
                  dangerouslySetInnerHTML={{ __html: t.html_content || '<div style="padding:20px;color:#94a3b8;text-align:center">אין תצוגה מקדימה</div>' }}
                  style={{ transform: 'scale(0.5)', transformOrigin: 'top right', height: '300px', width: '200%', pointerEvents: 'none' }}
                />
              </div>
              <div className="p-4 flex-1 flex flex-col gap-2">
                <h3 className="font-bold text-slate-900 truncate">{t.template_name}</h3>
                <p className="text-sm text-slate-500 truncate">{t.subject || '—'}</p>
                <p className="text-xs text-slate-400">{t.updated_date ? new Date(t.updated_date).toLocaleDateString('he-IL') : ''}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Button size="sm" variant="outline" onClick={() => navigate(`/EmailDesigner?editTemplate=${t.id}`)} className="gap-1"><Pencil className="w-3.5 h-3.5" /> עריכה</Button>
                  <Button size="sm" variant="outline" onClick={() => handleDuplicate(t)} className="gap-1"><Copy className="w-3.5 h-3.5" /> שכפול</Button>
                  <Button size="sm" variant="outline" onClick={() => handleDelete(t.id)} className="gap-1 text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}