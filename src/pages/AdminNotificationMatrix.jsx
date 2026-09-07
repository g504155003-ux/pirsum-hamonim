import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Bell, Search, ArrowRight, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import NotificationMatrixHeader from '@/components/admin/NotificationMatrixHeader';
import NotificationMatrixRow from '@/components/admin/NotificationMatrixRow';
import { NOTIF_COLUMNS } from '@/components/admin/notificationMatrixConfig';

export default function AdminNotificationMatrix() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [search, setSearch] = useState('');
  const [savingCells, setSavingCells] = useState(new Set());

  useEffect(() => {
    let alive = true;
    base44.auth.me().then(async (user) => {
      if (!alive) return;
      if (user?.role !== 'admin') {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);
      try {
        const list = await base44.entities.Business.list('-created_date', 2000);
        if (alive) setBusinesses(list);
      } finally {
        if (alive) setLoading(false);
      }
    }).catch(() => {
      if (alive) { setIsAdmin(false); setLoading(false); }
    });
    return () => { alive = false; };
  }, []);

  const handleToggle = async (businessId, key, value) => {
    const cellId = `${businessId}:${key}`;
    setSavingCells((prev) => new Set(prev).add(cellId));
    setBusinesses((prev) => prev.map((b) => (b.id === businessId ? { ...b, [key]: value } : b)));
    try {
      await base44.entities.Business.update(businessId, { [key]: value });
    } catch (e) {
      setBusinesses((prev) => prev.map((b) => (b.id === businessId ? { ...b, [key]: !value } : b)));
      toast({
        title: 'שגיאה בעדכון',
        description: 'לא ניתן היה לעדכן את מצב ההתראה. נסה שוב.',
        variant: 'destructive',
      });
    } finally {
      setSavingCells((prev) => {
        const next = new Set(prev);
        next.delete(cellId);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md text-center" dir="rtl">
        <ShieldAlert className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-slate-900 mb-2">אין הרשאה</h1>
        <p className="text-slate-500">עמוד זה זמין למנהלי המערכת בלבד.</p>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = q
    ? businesses.filter((b) => (b.name || '').toLowerCase().includes(q))
    : businesses;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl" dir="rtl">
      <a href={createPageUrl('Admin')} className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 font-bold mb-4">
        <ArrowRight className="w-4 h-4" />
        חזרה ללוח הניהול
      </a>

      <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
              <div className="bg-teal-50 p-2 rounded-lg"><Bell className="w-5 h-5 text-teal-600" /></div>
              מצב התראות מערכת — כל העסקים
            </CardTitle>
            <div className="relative md:w-72">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="חיפוש לפי שם עסק..."
                className="h-12 border-2 pr-10 rounded-xl bg-white"
              />
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-2">
            {filtered.length} עסקים מוצגים. ניתן להדליק/לכבות כל התראה ישירות מהטבלה — השינוי נשמר מיד.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {businesses.length === 0 ? (
            <div className="py-16 text-center text-slate-500">לא נמצאו עסקים במערכת.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <NotificationMatrixHeader />
                <tbody>
                  {filtered.map((business) => (
                    <NotificationMatrixRow
                      key={business.id}
                      business={business}
                      onToggle={handleToggle}
                      savingCells={savingCells}
                    />
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={NOTIF_COLUMNS.length + 1} className="py-12 text-center text-slate-500">
                        לא נמצאו עסקים התואמים לחיפוש "{search}"
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}