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
import { Phone, Bell, Save, ArrowRight, CheckCircle2 } from 'lucide-react';
import { TZINTUK_NOTICE, REMINDER_MINUTES } from '@/lib/tzintukLabels';

export default function TzintukSettings({ embedded = false, onComplete, onBack } = {}) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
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
  const [savedPhone,setSavedPhone] = useState('');
  const [editingPhone,setEditingPhone] = useState(false);
  const [codeRequested,setCodeRequested] = useState(false);
  const [userId,setUserId] = useState('');
  const [phoneEventCode,setPhoneEventCode]=useState('');
  const showPhoneEventCode=async()=>{
    setSaving(true);setError('');
    try{
      const r=await base44.functions.invoke('saveTzintukSettings',{action:'phone_calendar_code'});
      const data=r?.data??r;
      if(!data?.code)throw new Error(data?.error || 'לא ניתן להציג קוד כרגע');
      setPhoneEventCode(data.code);
    }catch(e){setError(e?.response?.data?.error || e.message);}
    finally{setSaving(false);}
  };

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me().catch(() => null);
        if (!me) { setError('יש להתחבר לאתר כדי לנהל את הצינתוקים.'); return; }
        setAuthenticated(true);setUserId(me.id);
        const res = await base44.functions.invoke('saveTzintukSettings', {});
        const data = res?.data ?? res;
        if (data?.settings) {
          setPhone(data.settings.phone || '');setSavedPhone(data.settings.phone || '');
          setCodeRequested(!!data.settings.phone_verified || !!data.settings.registration_expires_at);
          try {
            const cached=JSON.parse(sessionStorage.getItem('tz-enrollment:'+me.id) || 'null');
            if(cached?.phone===data.settings.phone && cached.expires>Date.now()) {setRegistrationCode(cached.code);setCodeRequested(true);}
          } catch { /* Storage may be unavailable; server state still restores the step. */ }
          setVerified(data.settings.phone_verified === true && data.settings.list_membership_verified === true);
          setDefaultMinutes(String(data.settings.default_minutes_before || 30));
          setServiceEnabled(data.settings.service_enabled !== false);
          setQuietStart(data.settings.quiet_start || '');
          setQuietEnd(data.settings.quiet_end || '');
        }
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
      setSavedPhone(data.settings?.phone || phone.trim());setEditingPhone(false);
      setRegistrationCode('');setCodeRequested(false);
      setMessage('ההגדרות נשמרו בהצלחה');
    } catch (err) {
      setError(err?.message || 'השמירה נכשלה');
    } finally {
      setSaving(false);
    }
  };

  const savePhone = async (event) => {
    event.preventDefault();setSaving(true);setError('');setMessage('');
    try {
      const res=await base44.functions.invoke('saveTzintukSettings',{phone:phone.trim()});
      const data=res?.data ?? res;if(data.error) throw new Error(data.error);
      setPhone(data.settings.phone);setSavedPhone(data.settings.phone);setEditingPhone(false);
      setVerified(data.settings.phone_verified===true && data.settings.list_membership_verified===true);
      setCodeRequested(false);setRegistrationCode('');
      try {sessionStorage.removeItem('tz-enrollment:'+userId);} catch { /* optional cache */ }
    } catch(err) {setError(err?.response?.data?.error || err.message || 'שמירת המספר נכשלה');}
    finally {setSaving(false);}
  };
  const enroll = async (action) => {
    setSaving(true);setError('');setMessage('');
    try {
      const result=await base44.functions.invoke('enrollTzintuk',{action});
      const data=result?.data ?? result;if(data.error) throw new Error(data.error);
      if(data.code) {
        setRegistrationCode(data.code);setCodeRequested(true);
        try {sessionStorage.setItem('tz-enrollment:'+userId,JSON.stringify({phone:savedPhone,code:data.code,expires:Date.now()+15*60000}));} catch { /* optional cache */ }
      }
      if(data.success || data.already_verified) {
        setRegistrationCode('');setVerified(true);setServiceEnabled(true);
        setMessage('המספר אומת בהצלחה ומוכן לקבלת צינתוקים.');
        try {sessionStorage.removeItem('tz-enrollment:'+userId);} catch { /* optional cache */ }
        onComplete?.();
      }
    } catch(err) {
      const detail=err?.response?.data?.error || err.message || 'נסה שוב בעוד רגע';
      setError(action==='verify' ? 'ההרשמה עדיין לא אושרה. אם השלמת את ההוראות בטלפון, המתן מעט ולחץ שוב על בדיקת הרשמה והפעלה. אפשר גם לרענן את הדף ולבדוק שוב. '+detail : detail);
    } finally {setSaving(false);}
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={embedded ? "p-1" : "min-h-screen bg-slate-50 py-8 px-4"} dir="rtl">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          {embedded ? <Button variant="outline" onClick={onBack}>חזרה לאירוע</Button> : <Link to="/GoogleCalendarMonthly">
            <Button variant="outline" size="icon" className="rounded-xl"><ArrowRight className="w-4 h-4" /></Button>
          </Link>}
          <div className="bg-white p-3 rounded-2xl shadow-sm">
            <Bell className="w-7 h-7 text-teal-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">הגדרות שירות צינתוקים</h1>
            <p className="text-slate-500 text-sm">{verified ? 'ניהול הצינתוקים והמספרים שלך' : 'הזנת מספר ← אימות בטלפון ← סיום'}</p>
          </div>
        </div>

        <Card className="border-0 shadow-sm rounded-3xl">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-slate-900 text-lg font-bold">
              <Phone className="w-5 h-5 text-teal-600" />
              ההגדרות שלי
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {!verified && <>
              {(!savedPhone || editingPhone) ? <form onSubmit={savePhone} className="space-y-3">
                <Label htmlFor="tz-first-phone">באיזה מספר לקבל צינתוקים?</Label>
                <Input id="tz-first-phone" type="tel" dir="ltr" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="0501234567" required disabled={saving} />
                <Button type="submit" disabled={saving || !authenticated || !phone.trim()}>{saving ? 'שומר…' : 'שמור והמשך'}</Button>
              </form> : <section className="space-y-3" aria-label="הרשמה עצמית לצינתוק">
                <h2 className="font-bold">הרשמה עצמית לצינתוק</h2>
                <p className="text-sm">המספר שלך: <bdi dir="ltr">{savedPhone}</bdi></p>
                <p className="text-sm">קבל קוד אימות, ואז חייג מהמספר הזה לקו ובצע את ההוראות.</p>
                <Button disabled={saving || !authenticated} onClick={()=>enroll('begin')}>{saving ? 'ממתין…' : codeRequested ? 'קבלת קוד חדש' : 'קבלת קוד אימות'}</Button>
                {codeRequested && <div className="rounded-xl bg-teal-50 p-3 space-y-3">
                  {registrationCode && <p className="text-xl font-bold">קוד אימות: <bdi dir="ltr">{registrationCode}</bdi></p>}
                  <p className="text-sm">חייג מהמספר ששמרת ל־<bdi dir="ltr">083132324</bdi>, הקש 7, הזן את הקוד ובסיום הקש סולמית. לאחר מכן אשר הצטרפות. הקוד תקף ל־15 דקות. לאחר מכן חזור לכאן.</p>
                  {!registrationCode && <p className="text-sm">אם אין בידך קוד תקף, לחץ על „קבלת קוד חדש”.</p>}
                  <Button disabled={saving} onClick={()=>enroll('verify')}>{saving ? 'בודק…' : 'בדיקת הרשמה והפעלה'}</Button>
                  <p className="text-xs">השלמת את ההוראות? לחץ לבדיקה. אם ההרשמה עדיין לא נקלטה, המתן מעט ונסה שוב או רענן את הדף.</p>
                </div>}
                <Button variant="link" disabled={saving} onClick={()=>{setEditingPhone(true);setError('');}}>תיקון מספר הטלפון</Button>
              </section>}
            </>}
            {verified && <>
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

            </>}
            <p className="text-xs text-slate-500 leading-relaxed">{TZINTUK_NOTICE}</p>

            {message && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="w-4 h-4" /> {message}
              </div>
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            {verified && <Button className="bg-teal-600 hover:bg-teal-700 w-full sm:w-auto" onClick={handleSave} disabled={saving || !authenticated}>
              <Save className="w-4 h-4 ml-2" />
              {saving ? 'שומר…' : 'שמירת הגדרות'}
            </Button>}
          </CardContent>
        </Card>
        {authenticated && verified && !embedded && <Card className="mt-4">
          <CardContent className="p-4 space-y-2">
            <h2 className="font-bold">קביעת אירוע מהטלפון — שלוחה 4</h2>
            <p className="text-sm">חייג מהמספר הראשי המאומת והזן את הקוד האישי. שמור את הקוד לעצמך. האירוע יתווסף ליומן Google בפתיחת היומן באתר.</p>
            <Button variant="outline" disabled={saving} onClick={showPhoneEventCode}>הצגת קוד אישי</Button>
            {phoneEventCode && <p role="status" dir="ltr" className="font-mono text-lg">{phoneEventCode}</p>}
          </CardContent>
        </Card>}
        {authenticated && verified && <TzintukRecipients />}
      </div>
    </div>
  );
}