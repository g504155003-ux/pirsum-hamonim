import { calendarReminderGroups } from '@/lib/calendarReminderGroups';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, CalendarPlus, RefreshCw, Clock, MapPin, ExternalLink, LogOut, Bell, BellRing, Settings, Info, ShieldAlert, Trash2, Pencil } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addMonths, isSameDay } from 'date-fns';
import { he } from 'date-fns/locale';
import MonthCalendarGrid from '@/components/calendar/MonthCalendarGrid';
import AddEventDialog from '@/components/calendar/AddEventDialog';
import ReminderDialog from '@/components/calendar/ReminderDialog';
import EditEventDialog from '@/components/calendar/EditEventDialog';
import { TZINTUK_NOTICE, REMINDER_STATUS_LABELS, SYNC_STATE_LABELS } from '@/lib/tzintukLabels';
import { friendlyCalendarError } from '@/lib/calendarErrorMessages';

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
  const [reminders, setReminders] = useState([]);
  const [tzSettings, setTzSettings] = useState(null);
  const [syncState, setSyncState] = useState(null);
  const [reminderEvent, setReminderEvent] = useState(null);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editEvent, setEditEvent] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  const [phoneSyncPending,setPhoneSyncPending]=useState(0);
  const [phoneEmailLate,setPhoneEmailLate]=useState(false);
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
      setPhoneSyncPending(data?.phone_sync_pending || 0);
      setPhoneEmailLate(!!data?.phone_email_reminder_late);
      setCalendarName(data?.calendar || null);
      setConnected(true);
    } catch (err) {
      setConnected(false);
      setEvents([]);
      setCalendarName(null);
      setError(friendlyCalendarError(err, 'שליפת האירועים נכשלה. ייתכן שהיומן אינו מחובר.'));
    }
  }, []);

  // טעינת הגדרות הצינתוק, סנכרון תזכורות מול Google ורענון התור המקומי
  const refreshExtras = useCallback(async () => {
    try {
      const me = await base44.auth.me();
      try {
        const settingsRes = await base44.functions.invoke('saveTzintukSettings', {});
        const sd = settingsRes?.data ?? settingsRes;
        setTzSettings({ settings: sd?.settings || null, assignment: sd?.assignment || null });
      } catch {
        setTzSettings({ settings: null, assignment: null });
      }
      try {
        const rem = await base44.entities.TzintukReminder.filter({ user_id: me.id, $or:[{status:{$in:['pending','claimed','unknown']}},{status:'cancelled',yemot_sync_status:'unknown'}] }, { limit: 50 });
        setReminders((rem?.items ?? rem) || []);
      } catch {
        setReminders([]);
      }
      try {
        const syncRes = await base44.functions.invoke('syncTzintukReminders', {});
        const sdata = syncRes?.data ?? syncRes;
        setSyncState(sdata?.complete === false ? 'incomplete' : 'ok');
        const rem2 = await base44.entities.TzintukReminder.filter({ user_id: me.id, $or:[{status:{$in:['pending','claimed','unknown']}},{status:'cancelled',yemot_sync_status:'unknown'}] }, { limit: 50 });
        setReminders((rem2?.items ?? rem2) || []);
      } catch {
        setSyncState('incomplete');
      }
    } catch {
      setSyncState('incomplete');
    }
  }, []);

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) {
        const me = await base44.auth.me();
        setUser(me);
        await fetchEvents(monthDate);
        await refreshExtras();
      }
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchEvents, refreshExtras]);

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
      const popup = window.open('', 'google-calendar-connect', 'width=500,height=650');
      const redirectUrl = await base44.connectors.connectAppUser(CONNECTOR_ID);
      if (!popup) {
        window.location.href = redirectUrl;
        return;
      }
      popup.location.href = redirectUrl;

      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        window.removeEventListener('message', onMessage);
        clearInterval(interval);
        fetchEvents(monthDate);
        setBusy(false);
      };
      const onMessage = (event) => {
        if (event.data && event.data.type === 'oauth_callback') cleanup();
      };
      window.addEventListener('message', onMessage);
      const interval = setInterval(() => {
        if (popup.closed) cleanup();
      }, 1000);
    } finally {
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
      setReminders([]);
    } catch { /* התעלם */ } finally { setBusy(false); }
  };

  const handleFullRefresh = async () => {
    setRefreshing(true);
    await fetchEvents(monthDate);
    await refreshExtras();
    setRefreshing(false);
  };

  const openReminder = (ev) => {
    setReminderEvent(ev);
    setReminderOpen(true);
  };

  // מחיקת אירוע מהיומן, וביטול תזכורת הצינתוק שתוזמנה לו — אחרת יישלח צינתוק לפגישה שנמחקה
  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`למחוק את האירוע "${ev.title}" מהיומן? הפעולה אינה ניתנת לביטול.`)) return;
    setDeletingId(ev.id);
    setError('');
    try {
      const res = await base44.functions.invoke('deleteGoogleCalendarEvent', { event_id: ev.id });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      if (reminderByEvent[ev.id] || /^c[0-9a-f]{64}$/.test(ev.id)) {
        await base44.functions.invoke('scheduleTzintukReminder', {
          action: 'cancel', event: { event_id: ev.id, occurrence_id: null },
        }).catch(() => null);
      }
      setRefreshing(true);
      await fetchEvents(monthDate);
      await refreshExtras();
    } catch (err) {
      setError(friendlyCalendarError(err, 'מחיקת האירוע נכשלה. נסה שוב בעוד רגע.'));
    } finally {
      setDeletingId(null);
      setRefreshing(false);
    }
  };

  const selectedDayEvents = useMemo(() => {
    return events
      .filter((ev) => ev.start && isSameDay(new Date(ev.start), selectedDate))
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [events, selectedDate]);

  const reminderByEvent = useMemo(() => {
    return calendarReminderGroups(reminders);
  }, [reminders]);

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
            <div className="flex flex-wrap gap-2">
              <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl" onClick={() => setShowAddEvent(true)}>
                <CalendarPlus className="w-4 h-4 ml-2" /> הוסף אירוע
              </Button>
              <Link to="/TzintukSettings">
                <Button variant="outline" className="rounded-xl">
                  <Bell className="w-4 h-4 ml-2" /> הגדרות צינתוק
                </Button>
              </Link>
              <Button variant="outline" className="rounded-xl" onClick={goToToday} disabled={refreshing}>היום</Button>
              <Button variant="outline" className="rounded-xl" onClick={handleFullRefresh} disabled={refreshing}>
                <RefreshCw className={`w-4 h-4 ml-2 ${refreshing ? 'animate-spin' : ''}`} /> רענן
              </Button>
              <Button variant="outline" className="rounded-xl text-red-600 hover:bg-red-50 border-red-200" onClick={handleDisconnect} disabled={busy}>
                <LogOut className="w-4 h-4 ml-2" /> התנתק
              </Button>
              {user.role === 'admin' && (
                <Link to="/TzintukAdmin">
                  <Button variant="outline" className="rounded-xl">
                    <Settings className="w-4 h-4 ml-2" /> ניהול פיילוט
                  </Button>
                </Link>
              )}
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
          <>
            {tzSettings && !tzSettings.assignment && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                לקבלת צינתוקים יש להגדיר ולאמת מספר טלפון בהגדרות הצינתוק.
              </div>
            )}
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="flex-1">{error}</span>
                <button type="button" className="text-red-500 hover:text-red-700 text-xs underline shrink-0" onClick={() => setError('')}>
                  סגור
                </button>
              </div>
            )}
            {phoneEmailLate && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">אירוע מהטלפון נוסף ליומן לאחר מועד תזכורת המייל שבחרת. אין להסתמך על שליחת מייל למועד שכבר עבר.</p>}
            {phoneSyncPending>0 && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">אירועים שנקבעו בטלפון עדיין ממתינים לסנכרון עם יומן Google. אפשר ללחוץ על רענן כדי לנסות שוב.</p>}
            {syncState === 'incomplete' && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <Info className="w-4 h-4 mt-0.5 shrink-0" />
                הסנכרון מול Google לא הושלם במלואו — מצב התזכורות עשוי שלא לשקף שינויים אחרונים.
              </div>
            )}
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
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{TZINTUK_NOTICE}</p>
                </div>
                <CardContent className="p-4">
                  {selectedDayEvents.length === 0 ? (
                    <p className="text-center text-slate-400 py-10 text-sm">אין אירועים ביום זה</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {selectedDayEvents.map((ev) => {
                        const reminder = reminderByEvent[ev.id];
                        return (
                          <div key={ev.id} className="py-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-slate-900 text-sm">{ev.title}</div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {ev.allDay ? 'כל היום' : format(new Date(ev.start), 'HH:mm') + (ev.end ? ' – ' + format(new Date(ev.end), 'HH:mm') : '')}
                                </div>
                                {ev.location && (
                                  <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                                    <MapPin className="w-3 h-3" /><span className="truncate">{ev.location}</span>
                                  </div>
                                )}
                                {reminder && (
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-100 px-2 py-0.5 text-teal-700">
                                      <BellRing className="w-3 h-3" />
                                      {reminder.cancellationPending ? 'ביטול בימות טרם אומת' : REMINDER_STATUS_LABELS[reminder.status] || reminder.status}
                                    </span>
                                    {reminder.phoneOrigin && <span className="text-slate-500">נקבע בטלפון · {reminder.deliveries.length} תזכורות</span>}
                                    {reminder.status === 'pending' && (
                                      <span className="text-slate-500">
                                        שליחה: {format(new Date(reminder.send_at), 'd/MM HH:mm')}
                                      </span>
                                    )}
                                    {reminder.last_sync_state && reminder.last_sync_state !== 'ok' && (
                                      <span className="text-amber-700">{SYNC_STATE_LABELS[reminder.last_sync_state]}</span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col gap-1.5 shrink-0 items-end">
                                {ev.htmlLink && (
                                  <a href={ev.htmlLink} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-600 hover:text-teal-700 inline-flex items-center gap-1">
                                    פתח ב-Google <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                {!ev.allDay && (
                                  <Button
                                    variant={reminder ? 'outline' : 'default'}
                                    size="sm"
                                    className={reminder ? 'rounded-lg text-teal-700 border-teal-200 h-7 px-2' : 'bg-teal-600 hover:bg-teal-700 text-white rounded-lg h-7 px-2'}
                                    onClick={() => openReminder(ev)}
                                  >
                                    <Bell className="w-3.5 h-3.5 ml-1" />
                                    {reminder ? 'תזכורת' : 'צינתוק'}
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="rounded-lg text-slate-600 hover:bg-slate-100 h-7 px-2"
                                  onClick={() => { setEditEvent(ev); setEditOpen(true); }}
                                >
                                  <Pencil className="w-3.5 h-3.5 ml-1" />
                                  עריכה
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="rounded-lg text-red-600 hover:bg-red-50 h-7 px-2"
                                  onClick={() => handleDeleteEvent(ev)}
                                  disabled={deletingId === ev.id}
                                >
                                  <Trash2 className="w-3.5 h-3.5 ml-1" />
                                  {deletingId === ev.id ? 'מוחק…' : 'מחק'}
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {connected && (
          <>
            <AddEventDialog
              open={showAddEvent}
              onClose={() => setShowAddEvent(false)}
              selectedDate={selectedDate}
              onCreated={() => {
                setShowAddEvent(false);
                setRefreshing(true);
                fetchEvents(monthDate).then(() => refreshExtras()).finally(() => setRefreshing(false));
              }}
            />
            <EditEventDialog
              open={editOpen}
              onClose={() => setEditOpen(false)}
              event={editEvent}
              reminder={editEvent ? reminderByEvent[editEvent.id] || null : null}
              onSaved={(warning) => {
                if (warning) setError(warning);
                setRefreshing(true);
                fetchEvents(monthDate).then(() => refreshExtras()).finally(() => setRefreshing(false));
              }}
            />
            <ReminderDialog
              open={reminderOpen}
              onClose={() => setReminderOpen(false)}
              event={reminderEvent}
              reminder={reminderEvent ? reminderByEvent[reminderEvent.id] || null : null}
              defaultMinutes={tzSettings?.settings?.default_minutes_before || 30}
              onSaved={() => {
                setReminderOpen(false);
                setRefreshing(true);
                refreshExtras().finally(() => setRefreshing(false));
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}