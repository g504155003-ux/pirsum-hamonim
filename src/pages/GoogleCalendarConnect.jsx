import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, CalendarPlus, LogOut, RefreshCw, ExternalLink, MapPin, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';

function formatEventDate(start, allDay) {
  if (!start) return '';
  const d = new Date(start);
  if (isNaN(d.getTime())) return start;
  if (allDay) return format(d, 'EEEE d בMMMM', { locale: he });
  return format(d, 'EEEE d בMMMM ‏· HH:mm', { locale: he });
}

export default function GoogleCalendarConnect() {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [calendarName, setCalendarName] = useState(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [checking, setChecking] = useState(false);

  // בדיקת החיבור ושליפת האירועים — 3 ניסיונות בהפרש 2 שניות לפני הצגת שגיאה
  const fetchEvents = useCallback(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await base44.functions.invoke('getGoogleCalendarEvents', {});
        const data = res?.data ?? res;
        if (data?.connected === false) {
          setConnected(false);
          setEvents([]);
          setCalendarName(null);
          setFetchFailed(false);
          return;
        }
        setEvents(data?.events || []);
        setCalendarName(data?.calendar || null);
        setConnected(true);
        setFetchFailed(false);
        return;
      } catch {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 2000));
      }
    }
    setConnected(false);
    setEvents([]);
    setCalendarName(null);
    setFetchFailed(true);
  }, []);

  const retryFetch = async () => {
    setChecking(true);
    await fetchEvents();
    setChecking(false);
  };

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) {
        const me = await base44.auth.me();
        setUser(me);
        await fetchEvents();
      }
      setLoading(false);
    });
  }, [fetchEvents]);

  const handleConnect = async () => {
    setBusy(true);
    try {
      const redirectUrl = await base44.connectors.connectAppUser(CONNECTOR_ID);
      window.location.href = redirectUrl;
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('להתנתק מהיומן של Google? ניתן להתחבר שוב בכל עת.')) return;
    setBusy(true);
    try {
      await base44.connectors.disconnectAppUser(CONNECTOR_ID);
      setConnected(false);
      setEvents([]);
      setCalendarName(null);
    } catch {
      // התעלם
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchEvents();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <Card className="max-w-md w-full text-center border-0 shadow-sm rounded-3xl">
          <CardContent className="p-10">
            <Calendar className="w-12 h-12 text-teal-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2 text-slate-900">נדרשת התחברות</h2>
            <p className="text-slate-500 mb-6">כדי לחבר את יומן Google שלך, יש להתחבר לחשבון שלך באתר.</p>
            <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => base44.auth.redirectToLogin()}>התחברות</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-white p-3 rounded-2xl shadow-sm">
            <Calendar className="w-7 h-7 text-teal-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">חיבור יומן Google אישי</h1>
            <p className="text-slate-500 text-sm">התחבר ליומן Google הפרטי שלך וצפה באירועים הקרובים</p>
          </div>
        </div>

        <Card className="border-0 shadow-sm rounded-3xl overflow-hidden mb-6">
          <CardContent className="p-8">
            {fetchFailed ? (
              <div className="text-center py-6">
                <div className="bg-red-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <RefreshCw className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">שגיאה בבדיקת החיבור</h3>
                <p className="text-slate-500 mb-6 max-w-md mx-auto">
                  לא הצלחנו לבדוק את מצב החיבור ליומן Google. נסה שוב.
                </p>
                <Button
                  className="bg-teal-600 hover:bg-teal-700 px-8 py-3 h-auto text-base"
                  onClick={retryFetch}
                  disabled={checking}
                >
                  {checking ? (
                    <><span className="w-5 h-5 ml-2 border-2 border-white/30 border-t-white rounded-full animate-spin" /> בודק…</>
                  ) : (
                    <><RefreshCw className="w-5 h-5 ml-2" /> נסה שוב</>
                  )}
                </Button>
              </div>
            ) : !connected ? (
              <div className="text-center py-6">
                <div className="bg-teal-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <CalendarPlus className="w-8 h-8 text-teal-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">היומן אינו מחובר</h3>
                <p className="text-slate-500 mb-6 max-w-md mx-auto">
                לחץ על הכפתור ואשר את הגישה ליומן Google שלך. החיבור נשמר אישית עבורך בלבד.
                </p>
                <Button
                  className="bg-teal-600 hover:bg-teal-700 px-8 py-3 h-auto text-base"
                  onClick={handleConnect}
                  disabled={busy}
                >
                  {busy ? 'מתחבר…' : <><CalendarPlus className="w-5 h-5 ml-2" /> חיבור ליומן Google</>}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="font-bold text-slate-900">מחובר</span>
                  </div>
                  <p className="text-slate-500 text-sm">
                    {calendarName ? `יומן: ${calendarName}` : 'היומן שלך מחובר בהצלחה'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link to="/GoogleCalendarMonthly">
                    <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl px-5">תצוגת יומן חודשי</Button>
                  </Link>
                  <Button variant="outline" className="rounded-xl" onClick={handleRefresh} disabled={refreshing}>
                    <RefreshCw className={`w-4 h-4 ml-2 ${refreshing ? 'animate-spin' : ''}`} />
                    רענן
                  </Button>
                  <Button variant="outline" className="rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200" onClick={handleDisconnect} disabled={busy}>
                    <LogOut className="w-4 h-4 ml-2" />
                    התנתק
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {connected && (
          <Card className="border-0 shadow-sm rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
              <CardTitle className="flex items-center gap-2 text-slate-900 text-lg font-bold">
                <Clock className="w-5 h-5 text-teal-600" />
                אירועים קרובים
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {events.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Calendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  אין אירועים קרובים ביומן
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {events.map((ev) => (
                    <div key={ev.id} className="flex items-start gap-3 py-4 px-2">
                      <div className="bg-teal-50 p-2 rounded-lg mt-0.5 shrink-0">
                        <Calendar className="w-4 h-4 text-teal-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{ev.title}</div>
                        <div className="text-sm text-slate-500 mt-0.5">
                          {formatEventDate(ev.start, ev.allDay)}
                        </div>
                        {ev.location && (
                          <div className="text-sm text-slate-400 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            <span className="truncate">{ev.location}</span>
                          </div>
                        )}
                      </div>
                      {ev.htmlLink && (
                        <a href={ev.htmlLink} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-700 shrink-0 mt-1">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}