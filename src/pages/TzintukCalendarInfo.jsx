import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BellRing, Mail, Smartphone, RefreshCw, CalendarDays, Clock, ArrowLeft, Volume2 } from 'lucide-react';

const CALENDAR_URL = '/GoogleCalendarMonthly';

function CalendarCta({ label = 'מעבר ליומן גוגל' }) {
  return (
    <Link to={CALENDAR_URL}>
      <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl px-7 py-3 h-auto text-base font-bold shadow-md hover:shadow-lg transition-all">
        <CalendarDays className="w-5 h-5 ml-2" />
        {label}
        <ArrowLeft className="w-4 h-4 mr-2" />
      </Button>
    </Link>
  );
}

const points = [
  {
    icon: Mail,
    title: 'המייל מתפספס',
    text: 'אירוע ביומן Google שולח התראה למייל. מי שלא יושב מול המחשב בשעת ההתראה — פשוט לא יודע שהפגישה מתקרבת.',
  },
  {
    icon: Smartphone,
    title: 'הצינתוק מגיע לטלפון',
    text: 'התראה קולית חינמית לטלפון הכשר: שם האירוע והשעה מוקראים לכם, בלי אפליקציה ובלי אינטרנט.',
  },
  {
    icon: Volume2,
    title: 'עוד צינתוק בהמשך',
    text: 'צריך תזכורת נוספת? קובעים צינתוק שני למועד אחר — ולא מפספסים שוב.',
  },
  {
    icon: RefreshCw,
    title: 'סנכרון דו־כיווני',
    text: 'אירוע שנקבע ביומן Google מופיע אוטומטית ביומן באתר — ולהפך. הכול מסונכרן, בלי הקלדות כפולות.',
  },
];

export default function TzintukCalendarInfo() {
  return (
    <div className="bg-slate-50 min-h-screen py-10 px-4" dir="rtl">
      <div className="max-w-3xl mx-auto">
        {/* כותרת */}
        <div className="text-center mb-8">
          <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 mb-4">
            בקרוב
          </span>
          <div className="bg-white w-16 h-16 rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
            <BellRing className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight mb-3">
            התראות יומן גוגל לטלפון הכשר
          </h1>
          <p className="text-slate-600 text-base md:text-lg leading-relaxed max-w-xl mx-auto">
            כל פגישה, מטלה ותזכורת שנקבעה ביומן — הופכת לצינתוק שמגיע אליכם, גם כשלא נמצאים ליד המחשב.
          </p>
          <div className="mt-6">
            <CalendarCta />
          </div>
        </div>

        {/* הבעיה */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 md:p-8 mb-6">
          <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-3">הבעיה שהכרנו מקרוב</h2>
          <p className="text-slate-600 leading-relaxed">
            יומן Google שולח התראה למייל בלבד. אם בשעת ההתראה לא הייתם מול המחשב, לא היתה שום דרך לדעת שהאירוע מתקרב —
            וכך נשכחו פגישות, מטלות ותזכורות חשובות.
          </p>
        </div>

        {/* הפתרון */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 md:p-8 mb-6">
          <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-5">הפתרון: צינתוק לטלפון הכשר</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {points.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm md:text-base mb-1">{title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-100 p-3 text-sm text-teal-800">
            <Clock className="w-4 h-4 shrink-0" />
            <span>התזכורת נשלחת בזמן שתבחרו לפני האירוע — פגישה, בדיקה או כל אירוע אחר.</span>
          </div>
        </div>

        {/* סיום */}
        <div className="text-center bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 text-white">
          <h2 className="text-xl md:text-2xl font-black mb-2">מתחילים?</h2>
          <p className="text-slate-300 mb-6 leading-relaxed">
            חברו את יומן Google, קבעו אירוע והפעילו צינתוק — ותנו ליומן להזכיר לכם בעצמו.
          </p>
          <CalendarCta label="ליומן גוגל שלי" />
        </div>
      </div>
    </div>
  );
}