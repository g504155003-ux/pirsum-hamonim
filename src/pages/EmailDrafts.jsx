import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, FileEdit, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EmailDesignerBackButton from '@/components/email-designer/EmailDesignerBackButton';

export default function EmailDrafts() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await base44.entities.EmailDraft.list('-updated_date', 200);
      setItems(list || []);
    } catch { toast.error('שגיאה בטעינת טיוטות'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!confirm('למחוק את הטיוטה?')) return;
    try { await base44.entities.EmailDraft.delete(id); toast.success('הטיוטה נמחקה'); load(); }
    catch { toast.error('מחיקה נכשלה'); }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6" dir="rtl">
      <div className="mb-4">
        <EmailDesignerBackButton />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileEdit className="w-6 h-6 text-teal-600" /> הטיוטות שלי
          </h1>
          <p className="text-sm text-slate-500 mt-1">מיילים שמורים שלא נשלחו עדיין — ניתן לחזור ולהמשיך לערוך.</p>
        </div>
        <Link to="/EmailDesigner?new=1">
          <Button className="gap-2 bg-teal-600 hover:bg-teal-700"><Plus className="w-4 h-4" /> מייל חדש</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <FileEdit className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>אין טיוטות עדיין.</p>
          <Link to="/EmailDesigner?new=1"><Button className="mt-4 bg-teal-600 hover:bg-teal-700">צור מייל חדש</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((d) => (
            <div key={d.id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col gap-2">
              <h3 className="font-bold text-slate-900 truncate">{d.subject || 'טיוטה ללא נושא'}</h3>
              {d.recipients && d.recipients.length > 0 && (
                <p className="text-xs text-slate-500" dir="ltr">נמענים: {d.recipients.join(', ')}</p>
              )}
              <p className="text-xs text-slate-400">{d.updated_date ? new Date(d.updated_date).toLocaleString('he-IL') : ''}</p>
              <div className="flex gap-2 mt-2">
                <Button size="sm" variant="outline" onClick={() => navigate(`/EmailDesigner?draft=${d.id}`)} className="gap-1"><Pencil className="w-3.5 h-3.5" /> המשך עריכה</Button>
                <Button size="sm" variant="outline" onClick={() => handleDelete(d.id)} className="gap-1 text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}