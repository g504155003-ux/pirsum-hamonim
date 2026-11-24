import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ArrowRight, Users, Power, Activity, CalendarX2, RefreshCw, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { REMINDER_STATUS_LABELS, YEMOT_SYNC_LABELS } from '@/lib/tzintukLabels';

const SETTING_KEYS = {
  GLOBAL_STOP: 'tzintuk_global_stop',
  SIMULATION: 'tzintuk_simulation_mode',
  BILLING_STOP: 'tzintuk_billing_stop',
  SHABBAT_GEONAMEID: 'tzintuk_shabbat_geonameid',
};

export default function TzintukAdmin() {
  const [access, setAccess] = useState("checking");
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [pilotLists, setPilotLists] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedList, setSelectedList] = useState('');
  const [settingsMap, setSettingsMap] = useState({});
  const [reminders, setReminders] = useState([]);
  const [logs, setLogs] = useState([]);
  const [windows, setWindows] = useState([]);
  const [geonameid, setGeonameid] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [priceStatus, setPriceStatus] = useState('');
  async function priceLine(action) {
    setBusy(true);
    try {
      const {data} = await base44.functions.invoke('installPriceIvr', {action});
      setPriceStatus(data.message || data.error);
    } catch (err) {
      setPriceStatus(err.response?.data?.error || 'לא ניתן להתחבר לניהול השלוחה');
    } finally { setBusy(false); }
  }

  const loadAll = useCallback(async () => {
    try {
      const res = await base44.functions.invoke('adminAssignTzintukLists', { action: 'list' });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      setAssignments(data.assignments || []);
      setPilotLists(data.pilot_lists || []);
    } catch (err) {
      setError(err?.message || 'טעינת נתוני הניהול נכשלה');
    }
    try {
      // רשימת המשתמשים נשלפת מהדפדפן בתור מנהל
      const usersRes = await base44.entities.User.list({ limit: 200 });
      const usersData = usersRes?.items ?? usersRes;
      setUsers((usersData || []).map((u) => ({ id: u.id, email: u.email, full_name: u.full_name, role: u.role })));
    } catch {
      setUsers([]);
    }
    try {
      const settings = await base44.entities.SystemSetting.list({ limit: 100 });
      const map = {};
      ((settings?.items ?? settings) || []).forEach((s) => { if (s.key) map[s.key] = s; });
      setSettingsMap(map);
      setGeonameid(map[SETTING_KEYS.SHABBAT_GEONAMEID]?.value || '281184');
    } catch { /* מוצגים ברירות מחדל */ }
    try {
      const rem = await base44.entities.TzintukReminder.list({ limit: 50, sort: '-created_date' });
      setReminders((rem?.items ?? rem) || []);
    } catch { setReminders([]); }
    try {
      const lg = await base44.entities.TzintukLog.list({ limit: 50, sort: '-created_date' });
      setLogs((lg?.items ?? lg) || []);
    } catch { setLogs([]); }
    try {
      const win = await base44.entities.TzintukBlockedWindow.list({ limit: 100, sort: 'starts_at' });
      setWindows((win?.items ?? win) || []);
    } catch { setWindows([]); }
  }, []);

  useEffect(() => {
    (async () => {
      let user;
      try {
        user = await base44.auth.me();
      } catch (err) {
        const status = err.status ?? err.response?.status;
        setAccess([401, 403].includes(status) ? 'guest' : 'unavailable');
        setLoading(false);
        return;
      }
      if (user?.role === 'admin') {
        setAccess('admin');
        await loadAll();
      } else {
        setAccess(user ? 'member' : 'guest');
      }
      setLoading(false);
    })();
  }, [loadAll]);

  const upsertSetting = async (key, isEnabled, value) => {
    const existing = settingsMap[key];
    if (existing) {
      const patch = { is_enabled: isEnabled };
      if (value !== undefined) patch.value = value;
      await base44.entities.SystemSetting.update(existing.id, patch);
    } else {
      await base44.entities.SystemSetting.create({ key, is_enabled: isEnabled, ...(value !== undefined ? { value } : {}) });
    }
    await loadAll();
  };

  const handleAssign = async () => {
    if (!selectedUser || !selectedList) { setError('בחר משתמש ורשימה'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await base44.functions.invoke('adminAssignTzintukLists', { action: 'assign', user_id: selectedUser, yemot_list: selectedList });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      setMessage('השיוך נשמר בהצלחה');
      setSelectedUser('');
      setSelectedList('');
      await loadAll();
    } catch (err) {
      setError(err?.message || 'השיוך נכשל');
    } finally { setBusy(false); }
  };

  const handleUnassign = async (userId) => {
    if (!window.confirm('להסיר את השיוך לרשימת הצינתוקים?')) return;
    setBusy(true);
    try {
      await base44.functions.invoke('adminAssignTzintukLists', { action: 'unassign', user_id: userId });
      await loadAll();
    } catch (err) {
      setError(err?.message || 'הסרת השיוך נכשלה');
    } finally { setBusy(false); }
  };

  const handleSyncShabbat = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      await upsertSetting(SETTING_KEYS.SHABBAT_GEONAMEID, true, geonameid);
      const res = await base44.functions.invoke('syncShabbatWindows', {});
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      setMessage('זמני שבת וחגים סונכרנו');
    } catch (err) {
      setError(err?.message || 'הסנכרון נכשל');
    } finally { setBusy(false); }
  };

  // עצירה כללית חייבת לעבור בשרת: היא משביתה גם את המשימות שכבר נמסרו לתזמון בימות המשיח
  const handleGlobalStop = async (enabled) => {
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await base44.functions.invoke('setTzintukGlobalStop', { enabled });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      setMessage(enabled
        ? `השירות נעצר. הושבתו ${data?.disabled_count ?? 0} משימות מתוזמנות בימות המשיח.`
        : 'השירות הופעל מחדש');
      await loadAll();
    } catch (err) {
      setError(err?.message || 'שינוי מתג העצירה נכשל');
    } finally { setBusy(false); }
  };

  const handleManualDispatch = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await base44.functions.invoke('dispatchTzintukReminders', {});
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      setMessage(`הרצת שליחה בוצעה: ${JSON.stringify(data?.summary || data?.processed || 0)}`);
    } catch (err) {
      setError(err?.message || 'ההרצה נכשלה');
    } finally { setBusy(false); }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  const isGlobalStop = !!settingsMap[SETTING_KEYS.GLOBAL_STOP]?.is_enabled;
  const isSimulation = settingsMap[SETTING_KEYS.SIMULATION] ? settingsMap[SETTING_KEYS.SIMULATION].is_enabled !== false : true;
  const isBillingStop = !!settingsMap[SETTING_KEYS.BILLING_STOP]?.is_enabled;

  if (access !== 'admin') {
    return (
      <div dir="rtl" className="mx-auto max-w-lg p-8">
        <h1 className="mb-4 text-xl font-bold">ניהול הקו הטלפוני</h1>
        <p className="mb-4">{access === 'member' ? 'לחשבון המחובר אין הרשאת מנהל באתר.' :
          access === 'unavailable' ? 'לא הצלחנו לבדוק את הרשאות החשבון.' : 'כדי לנהל את השלוחה יש להתחבר לחשבון מנהל האתר.'}</p>
        {access === 'unavailable'
          ? <Button onClick={() => window.location.reload()}>בדיקה חוזרת</Button>
          : <Button onClick={() => access === 'member' ? base44.auth.logout(window.location.href) :
              base44.auth.redirectToLogin(window.location.href)}>{access === 'member' ? 'התנתקות להחלפת חשבון' : 'כניסה לחשבון מנהל'}</Button>}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4" dir="rtl">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/GoogleCalendarMonthly">
            <Button variant="outline" size="icon" className="rounded-xl"><ArrowRight className="w-4 h-4" /></Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">ניהול פיילוט צינתוקים</h1>
            <p className="text-slate-500 text-sm">שיוך משתמשים לרשימות, מתגי עצירה, תור תזכורות ויומן שליחות</p>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader><CardTitle>שלוחה 2 · השוואת מחירי מזון</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button variant="outline" disabled={busy} onClick={() => priceLine('inspect')}>בדיקת מצב השלוחה</Button>
            <Button disabled={busy} onClick={() => priceLine('install')}>הפעלת שלוחת המחירים</Button>
            <span role="status">{priceStatus}</span>
          </CardContent>
        </Card>
        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>
        )}
        {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <Card className="border-0 shadow-sm rounded-3xl mb-6">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-slate-900 text-lg font-bold">
              <Users className="w-5 h-5 text-teal-600" />
              שיוך משתמשים לרשימות (פיילוט: {pilotLists.join(', ')})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div className="space-y-1.5">
                <Label>משתמש</Label>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger><SelectValue placeholder="בחר משתמש" /></SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>רשימת צינתוקים</Label>
                <Select value={selectedList} onValueChange={setSelectedList}>
                  <SelectTrigger><SelectValue placeholder="בחר רשימה" /></SelectTrigger>
                  <SelectContent>
                    {pilotLists.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button className="bg-teal-600 hover:bg-teal-700" onClick={handleAssign} disabled={busy}>שיוך</Button>
            </div>
            <div className="divide-y divide-slate-100">
              {assignments.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">אין שיוכים עדיין</p>
              ) : (
                assignments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-medium text-slate-900">{a.user_email || a.user_id}</span>
                      <span className="text-slate-500 mr-2">רשימה: {a.yemot_list}{a.list_label ? ` · ${a.list_label}` : ''}</span>
                    </div>
                    <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50 rounded-lg" onClick={() => handleUnassign(a.user_id)} disabled={busy}>
                      הסרה
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm rounded-3xl mb-6">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-slate-900 text-lg font-bold">
              <Power className="w-5 h-5 text-teal-600" />
              מתגי שליטה
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <div>
                <Label>מצב הדמיה (ללא פנייה ל-RunTzintuk)</Label>
                <p className="text-xs text-slate-500 mt-1">בפיילוט מומלץ להשאיר פעיל — השליחות נרשמות כהדמיה בלבד.</p>
              </div>
              <Switch checked={isSimulation} onCheckedChange={(v) => upsertSetting(SETTING_KEYS.SIMULATION, v)} disabled={busy} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <div>
                <Label>עצירה כללית של השירות</Label>
                <p className="text-xs text-slate-500 mt-1">מפסיק כל שליחת צינתוק מתוזמנת — ומשבית גם את המשימות שכבר נמסרו לתזמון בימות המשיח.</p>
              </div>
              <Switch checked={isGlobalStop} onCheckedChange={handleGlobalStop} disabled={busy} />
            </div>
            {isBillingStop && (
              <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-3">
                <div>
                  <Label className="text-red-700">עצירה עקב חיוב שונה מאפס</Label>
                  <p className="text-xs text-red-600 mt-1">נרשם חיוב בימות המשיח — יש לברר ולאפס את הדגל לאחר הבדיקה.</p>
                </div>
                <Button variant="outline" size="sm" className="border-red-200 text-red-700 rounded-lg" onClick={() => upsertSetting(SETTING_KEYS.BILLING_STOP, false)} disabled={busy}>
                  איפוס הדגל
                </Button>
              </div>
            )}
            <Button variant="outline" onClick={handleManualDispatch} disabled={busy}>
              <Activity className="w-4 h-4 ml-2" /> הרצת שליחה ידנית עכשיו
            </Button>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm rounded-3xl mb-6">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-slate-900 text-lg font-bold">
              <CalendarX2 className="w-5 h-5 text-teal-600" />
              זמני שבת וחגים (חלונות חסומים)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div className="space-y-1.5">
                <Label>Geonameid של העיר (ברירת מחדל 281184 = ירושלים)</Label>
                <Input value={geonameid} onChange={(e) => setGeonameid(e.target.value)} />
              </div>
              <Button className="bg-teal-600 hover:bg-teal-700" onClick={handleSyncShabbat} disabled={busy}>
                <RefreshCw className="w-4 h-4 ml-2" /> סנכרון מ-hebcal
              </Button>
            </div>
            <div className="divide-y divide-slate-100">
              {windows.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">אין חלונות חסומים — הרץ סנכרון</p>
              ) : (
                windows.map((w) => (
                  <div key={w.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-medium text-slate-900">{w.title}</span>
                      <span className="text-slate-500 mr-2">
                        {format(new Date(w.starts_at), 'd/MM HH:mm', { locale: he })} – {format(new Date(w.ends_at), 'd/MM HH:mm', { locale: he })}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">{w.source === 'hebcal' ? 'hebcal' : 'ידני'}{w.city ? <><MapPin className="w-3 h-3 inline mr-1" />{w.city}</> : null}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="border-0 shadow-sm rounded-3xl">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-slate-900 text-lg font-bold">תור התזכורות (50 אחרונות)</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {reminders.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">אין תזכורות</p>
              ) : (
                <div className="divide-y divide-slate-100 text-sm">
                  {reminders.map((r) => (
                    <div key={r.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 truncate">{r.event_title || r.event_id}</span>
                        <span className="text-xs shrink-0 text-slate-500">{REMINDER_STATUS_LABELS[r.status] || r.status}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        שליחה מתוכננת: {format(new Date(r.send_at), 'd/MM HH:mm', { locale: he })} · {r.user_email || r.user_id}
                      </div>
                      <div className="text-xs mt-0.5 flex flex-wrap gap-x-2">
                        {r.yemot_sync_status ? (
                          <span className={r.yemot_sync_status === 'ok' ? 'text-emerald-700' : r.yemot_sync_status === 'error' ? 'text-red-600' : 'text-amber-700'}>
                            {YEMOT_SYNC_LABELS[r.yemot_sync_status] || r.yemot_sync_status}
                          </span>
                        ) : (
                          <span className="text-slate-400">מסלול המערכת</span>
                        )}
                        {r.yemot_task_id ? <span className="text-slate-400">משימה #{r.yemot_task_id}</span> : null}
                        {r.yemot_sync_error ? <span className="text-red-600">{r.yemot_sync_error}</span> : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm rounded-3xl">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-slate-900 text-lg font-bold">יומן שליחות (50 אחרונות)</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {logs.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">אין רישומי שליחה</p>
              ) : (
                <div className="divide-y divide-slate-100 text-sm">
                  {logs.map((l) => (
                    <div key={l.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900">{l.outcome}</span>
                        <span className="text-xs text-slate-500">{format(new Date(l.attempt_at), 'd/MM HH:mm', { locale: he })}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {l.simulated ? 'הדמיה' : 'אמת'}
                        {l.calls_count !== null && l.calls_count !== undefined ? ` · callsCount=${l.calls_count}` : ''}
                        {l.billing !== null && l.billing !== undefined ? ` · biling=${l.billing}` : ''}
                        {l.error_message ? ` · ${l.error_message}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}