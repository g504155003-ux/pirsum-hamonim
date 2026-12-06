import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, AlertCircle, BarChart3, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import TrafficKpis from '@/components/traffic/TrafficKpis';
import TrafficDailyChart from '@/components/traffic/TrafficDailyChart';
import TrafficBreakdowns from '@/components/traffic/TrafficBreakdowns';

const RANGES = [
  { days: 7, label: '7 ימים' },
  { days: 14, label: '14 ימים' },
  { days: 30, label: '30 ימים' },
];

export default function TrafficReport() {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [days, setDays] = useState(14);
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    base44.auth.me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoadingAuth(false));
  }, []);

  const loadReport = async (range = days) => {
    setIsLoading(true);
    setError('');
    try {
      const res = await base44.functions.invoke('getTrafficReport', { days: range });
      setReport(res?.data || null);
    } catch (e) {
      setError('שגיאה בטעינת הדוח: ' + (e?.message || e));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadReport(days);
  }, [user, days]);

  if (isLoadingAuth) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="container mx-auto py-20 text-center" dir="rtl">
        <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
        <p className="text-2xl font-bold text-gray-700">אין לך הרשאת גישה לעמוד זה.</p>
        <p className="text-slate-500 mt-2">דף זה מיועד למנהלי המערכת בלבד.</p>
      </div>
    );
  }

  const hasData = report && (report.totals?.humanViews > 0 || report.totals?.botHits > 0);

  return (
    <div className="min-h-screen bg-[#F8F9FA]" dir="rtl">
      <div className="bg-white border-b border-slate-100 mb-8">
        <div className="container mx-auto px-4 py-10">
          <a href="/Admin" className="text-teal-600 hover:text-teal-700 text-sm font-medium">← חזור לניהול</a>
          <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3 mt-2">
            <div className="bg-teal-100 p-2.5 rounded-xl">
              <BarChart3 className="w-7 h-7 text-teal-700" />
            </div>
            דוח תנועה אמיתית
          </h1>
          <p className="text-slate-500 mt-1">צפיות בעמודים של גולשים אמיתיים, בנפרד מבוטים וסורקים</p>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-16 space-y-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 flex flex-wrap items-center gap-2">
            {RANGES.map((r) => (
              <Button
                key={r.days}
                variant={days === r.days ? 'default' : 'outline'}
                onClick={() => setDays(r.days)}
                className={days === r.days ? 'bg-teal-600 hover:bg-teal-700 text-white' : ''}
              >
                {r.label}
              </Button>
            ))}
            <Button variant="outline" onClick={() => loadReport(days)} disabled={isLoading} className="mr-auto">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <RefreshCw className="w-4 h-4 ml-2" />}
              רענן
            </Button>
          </CardContent>
        </Card>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </div>
        )}

        {isLoading && (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-teal-600" />
          </div>
        )}

        {!isLoading && report && !hasData && (
          <div className="text-center py-16 text-slate-400">
            <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>עדיין לא נרשמו צפיות בטווח הזה. הנתונים מתחילים להיאסף מרגע אישור העוגיות באתר.</p>
          </div>
        )}

        {!isLoading && hasData && (
          <>
            <TrafficKpis totals={report.totals} />
            <TrafficDailyChart daily={report.daily} />
            <TrafficBreakdowns countries={report.countries} devices={report.devices} />
          </>
        )}
      </div>
    </div>
  );
}