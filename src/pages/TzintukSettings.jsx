import TzintukRecipients from '@/components/tzintuk/TzintukRecipients';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Phone, Bell, Save, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { TZINTUK_NOTICE, REMINDER_MINUTES } from '@/lib/tzintukLabels';

export default function TzintukSettings() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [assignment, setAssignment] = useState(null);
  const [phone, setPhone] = useState('');
  const [defaultMinutes, setDefaultMinutes] = useState('30');
  const [serviceEnabled, setServiceEnabled] = useState(true);
  const [quietStart, setQuietStart] = useState('');
  const [quietEnd, setQuietEnd] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [registrationCode,setRegistrationCode] = useState('');
  const [verified,setVerified] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me().catch(() => null);
        if (!me) { setError('יש להתחבר לאתר כדי לנהל את הצינתוקים.'); return; }
        setAuthenticated(true);
        const res = await base44.functions.invoke('saveTzintukSettings', {});
        const data = res?.data ?? res;
        if (data?.settings) {
          setPhone(data.settings.phone || '');
          setVerified(data.settings.phone_verified === true && data.settings.list_membership_verified === true);
          setDefaultMinutes(String(data.settings.default_minutes_before || 30));
          setServiceEnabled(data.settings.service_enabled !== false);
          setQuietStart(data.settings.quiet_start || '');
          setQuietEnd(data.settings.quiet_end || '');
        }
        setAssignment(data?.assignment || null);
      } catch (err) {
        setError(err?.message || 'טעינת ההגדרות נכשלה');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await base44.functions.invoke('saveTzintukSettings', {
        phone: phone.trim() || null,
        default_minutes_before: Number(defaultMinutes),
        service_enabled: serviceEnabled,
        quiet_start: quietStart || null,
        quiet_end: quietEnd || null,
      });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      setVerified(data.settings?.phone_verified === true && data.settings?.list_membership_verified === true);
      setServiceEnabled(data.settings?.service_enabled === true);
      setRegistrationCode('');
      setMessage('ההגדרות נשמרו בהצלחה');
    } catch (err) {
      setError(err?.message || 'השמירה נכשלה');
    } finally {
      setSaving(false);
    }
  };

  const enroll = async (action) => {
    setSaving(true);setError('');setMessage('');
    try {
      const result = await base44.functions.invoke('enrollTzintuk',{action});
      const data = result?.data ?? result;
      if(data.error) throw new Error(data.error);
      if(data.code) {setRegistrationCode(data.code);setMessage(data.instructions);}
      if(data.success || data.already_verified){setRegistrationCode('');setVerified(true);setServiceEnabled(true);setMessage('הטלפון אומת ושירות הצינתוקים פעיל');}
    } catch(err) {setError(err?.response?.data?.error || err?.message || 'ההרשמה נכשלה');}
    finally {setSaving(false);}
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4" dir="rtl">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/GoogleCalendarMonthly">
            <Button variant="outline" size="icon" className="rounded-xl"><ArrowRight className="w-4 h-4" /></Button>
          </Link>
          <div className="bg-white p-3 rounded-2xl shadow-sm">
            <Bell className="w-7 h-7 text-teal-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">הגדרות שירות צינתוקים</h1>
            <p className="text-slate-500 text-sm">טלפון, זמן התראה ברירת מחדל, שעות שקט והפעלת השירות</p>
          </div>
        </div>

        {!assignment && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
            אפשר להצטרף עצמאית: שמור מספר טלפון, קבל קוד אימות וחייג לשלוחה 7. אין צורך בשיוך מנהל.
          </div>
        )}
        {assignment && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            {verified ? 'הטלפון מאומת ומוכן לקבלת צינתוקים' : 'יש להשלים אימות טלפוני להפעלת הצינתוקים'}
          </div>
        )}

        <Card className="border-0 shadow-sm rounded-3xl">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-slate-900 text-lg font-bold">
              <Phone className="w-5 h-5 text-teal-600" />
              ההגדרות שלי
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="tz-phone">טלפון (לפורמט ישראלי, למשל 0501234567)</Label>
              <Input id="tz-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0501234567" inputMode="tel" />
              <p className="text-xs text-slate-500">המספר הראשי דורש אימות בעלות והתאמה לרשימת הצינתוקים. מספרים נוספים מצרפים בהמשך העמוד.</p>
            </div>

            <div className="space-y-2">
              <Label>זמן התראה ברירת מחדל לפני הפגישה</Label>
              <Select value={defaultMinutes} onValueChange={setDefaultMinutes}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REMINDER_MINUTES.map((m) => (
                    <SelectItem key={m} value={String(m)}>{m} דקות</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <div>
                <Label>הפעלת השירות</Label>
                <p className="text-xs text-slate-500 mt-1">כיבוי עוצר שליחת תזכורות עתידיות עבורך.</p>
              </div>
              <Switch checked={serviceEnabled} disabled={!verified} onCheckedChange={setServiceEnabled} />
            </div>

            <div className="space-y-2">
              <Label>שעות שקט אישיות (לפי Asia/Jerusalem, אופציונלי)</Label>
              <div className="grid grid-cols-2 gap-3">
                <Input type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} />
                <Input type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} />
              </div>
              <p className="text-xs text-slate-500">תזכורת שנופלת בשעות השקט מדולגת ולא נשלחת אוטומטית לאחר מכן.</p>
            </div>

            <div className="rounded-xl border border-teal-200 p-4 space-y-3">
              <h2 className="font-bold">הרשמה עצמאית לצינתוקים</h2>
              <p className="text-sm">שמור תחילה את מספר הטלפון. לאחר מכן קבל קוד, חייג מאותו מספר ל־083132324 והקש 7. הזן את הקוד ואשר הרשמה. בסיום חזור לכאן לבדיקת הרשמה והפעלה.</p>
              {registrationCode && <p className="text-lg font-bold">קוד אימות: <span dir="ltr">{registrationCode}</span> · תקף ל־15 דקות</p>}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={saving || !authenticated || !phone} onClick={()=>enroll('begin')}>קבלת קוד אימות</Button>
                <Button type="button" variant="outline" disabled={saving || !authenticated} onClick={()=>enroll('verify')}>בדיקת הרשמה והפעלה</Button>
              </div>
              <p className="text-sm">{verified ? 'הטלפון מאומת' : 'ממתין לאימות טלפוני'}</p>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">{TZINTUK_NOTICE}</p>

            {message && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="w-4 h-4" /> {message}
              </div>
            )}
            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button className="bg-teal-600 hover:bg-teal-700 w-full sm:w-auto" onClick={handleSave} disabled={saving || !authenticated}>
              <Save className="w-4 h-4 ml-2" />
              {saving ? 'שומר…' : 'שמירת הגדרות'}
            </Button>
          </CardContent>
        </Card>
        {authenticated && <TzintukRecipients />}
      </div>
    </div>
  );
}