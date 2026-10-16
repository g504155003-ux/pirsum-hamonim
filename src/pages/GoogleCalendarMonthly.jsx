import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, CalendarPlus, RefreshCw, Clock, MapPin, ExternalLink, LogOut } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addMonths, isSameDay } from 'date-fns';
import { he } from 'date-fns/locale';
import MonthCalendarGrid from '@/components/calendar/MonthCalendarGrid';
import AddEventDialog from '@/components/calendar/AddEventDialog';
import { openAppUserConnect } from '@/lib/appUserConnect';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';

export default function GoogleCalendarMonthly() {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [calendarName, setCalendarName] = useState(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [monthDate, setMonthDate] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [error, setError] = useState('');
  const [showAddEvent, setShowAddEvent] = useState(false);

  const fetchEvents = useCallback(async (mDate) => {
    setError('');
    try {
      const gridStart = startOfWeek(startOfMonth(mDate), { weekStartsOn: 0 });
      const gridEnd = endOfWeek(endOfMonth(mDate), { weekStartsOn: 0 });
      const res = await base44.functions.invoke('getGoogleCalendarEvents', {
        timeMin: gridStart.toISOString(),
        timeMax: gridEnd.toISOString(),
      });
      const data = res?.data ?? res;
      setEvents(data?.events || []);
      setCalendarName(data?.calendar || null);
      setConnected(true);
    } catch (err) {
      setConnected(false);
      setEvents([]);
      setCalendarName(null);
      setError(err?.message || 'שליפת האירועים נכשלה. ייתכן שהיומן אינו מחובר.');
    }
  }, []);

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) {
        const me = await base44.auth.me();
        setUser(me);
        await fetchEvents(monthDate);
      }
      setLoading(false);
    });
  }, [fetchEvents]);

  const changeMonth = async (delta) => {
    const next = startOfMonth(addMonths(monthDate, delta));
    setMonthDate(next);
    setRefreshing(true);
    await fetchEvents(next);
    setRefreshing(false);
  };

  const goToToday = async () => {
    const today = startOfMonth(new Date());
    setMonthDate(today);
    setSelectedDate(new Date());
    setRefreshing(true);
    await fetchEvents(today);
    setRefreshing(false);
  };

  const handleConnect = async () => {
    setBusy(true);
    try {
      await openAppUserConnect(CONNECTOR_ID, {
        onDone: () => { setBusy(false); fetchEvents(monthDate); },
      });
    } catch {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('להתנתק מהיומן של Google?')) return;
    setBusy(true);
    try {
      await base44.connectors.disconnectAppUser(CONNECTOR_ID);
      setConnected(false);
      setEvents([]);
      setCalendarName(null);
    } catch { /* התעלם */ } finally { setBusy(false); }
  };

  const selectedDayEvents = useMemo(() => {
    return events
      .filter((ev) => ev.start && isSameDay(new Date(ev.start), selectedDate))
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [events, selectedDate]);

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
            <p className="text-slate-500 mb-6">כדי לצפות ביומן Google שלך, יש להתחבר לחשבון.</p>
            <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => base44.auth.redirectToLogin()}>התחברות</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4" dir="rtl">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-white p-3 rounded-2xl shadow-sm">
              <Calendar className="w-7 h-7 text-teal-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">היומן שלי</h1>
              <p className="text-slate-500 text-sm">
                {connected ? (calendarName ? `מחובר · ${calendarName}` : 'מחובר ליומן Google') : 'יומן אינו מחובר'}
              </p>
            </div>
          </div>
          {connected && (
            <div className="flex gap-2">
              <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl" onClick={() => setShowAddEvent(true)}>
                <CalendarPlus className="w-4 h-4 ml-2" /> הוסף אירוע
              </Button>
              <Button variant="outline" className="rounded-xl" onClick={goToToday} disabled={refreshing}>היום</Button>
              <Button variant="outline" className="rounded-xl" onClick={() => { setRefreshing(true); fetchEvents(monthDate).finally(() => setRefreshing(false)); }} disabled={refreshing}>
                <RefreshCw className={`w-4 h-4 ml-2 ${refreshing ? 'animate-spin' : ''}`} /> רענן
              </Button>
              <Button variant="outline" className="rounded-xl text-red-600 hover:bg-red-50 border-red-200" onClick={handleDisconnect} disabled={busy}>
                <LogOut className="w-4 h-4 ml-2" /> התנתק
              </Button>
            </div>
          )}
        </div>

        {!connected ? (
          <Card className="border-0 shadow-sm rounded-3xl">
            <CardContent className="p-10 text-center">
              <div className="bg-teal-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <CalendarPlus className="w-8 h-8 text-teal-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">היומן אינו מחובר</h3>
              <p className="text-slate-500 mb-6 max-w-md mx-auto">{error || 'חבר את יומן Google שלך כדי לראות את הפגישות בתצוגה חודשית.'}</p>
              <Button className="bg-teal-600 hover:bg-teal-700 px-8 py-3 h-auto text-base" onClick={handleConnect} disabled={busy}>
                {busy ? 'מתחבר…' : <><CalendarPlus className="w-5 h-5 ml-2" /> חיבור ליומן Google</>}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2">
              <MonthCalendarGrid
                monthDate={monthDate}
                events={events}
                selectedDate={selectedDate}
                onPrev={() => changeMonth(-1)}
                onNext={() => changeMonth(1)}
                onSelectDay={(d) => setSelectedDate(d)}
              />
            </div>

            <Card className="border-0 shadow-sm rounded-2xl lg:sticky lg:top-6">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 rounded-t-2xl">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  {format(selectedDate, "EEEE d בMMMM", { locale: he })}
                </h3>
              </div>
              <CardContent className="p-4">
                {selectedDayEvents.length === 0 ? (
                  <p className="text-center text-slate-400 py-10 text-sm">אין אירועים ביום זה</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {selectedDayEvents.map((ev) => (
                      <div key={ev.id} className="py-3">
                        <div className="font-semibold text-slate-900 text-sm">{ev.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {ev.allDay ? 'כל היום' : format(new Date(ev.start), 'HH:mm') + (ev.end ? ' – ' + format(new Date(ev.end), 'HH:mm') : '')}
                        </div>
                        {ev.location && (
                          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /><span className="truncate">{ev.location}</span>
                          </div>
                        )}
                        {ev.htmlLink && (
                          <a href={ev.htmlLink} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:text-teal-700 mt-1 inline-flex items-center gap-1">
                            פתח ב-Google <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {connected && (
          <AddEventDialog
            open={showAddEvent}
            onClose={() => setShowAddEvent(false)}
            selectedDate={selectedDate}
            onCreated={() => {
              setShowAddEvent(false);
              setRefreshing(true);
              fetchEvents(monthDate).finally(() => setRefreshing(false));
            }}
          />
        )}
      </div>
    </div>
  );
}