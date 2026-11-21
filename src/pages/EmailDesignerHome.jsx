import React from 'react';
import { Link } from 'react-router-dom';
import FaqSection from '@/components/FaqSection';
import { FAQ_EMAIL_DESIGNER } from '@/lib/businessFaq';
import { Mail, Sparkles, Shield, Lock, FileText, LayoutTemplate, Send, Plus, ArrowLeft, Users } from 'lucide-react';

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'עיצוב ללא ידע טכני',
    text: 'בנה מיילים מרשימים ומקצועיים בעורך בלוקים פשוט ונוח — גרור, ערוך והתאם אישית ללא קוד.',
  },
  {
    icon: Mail,
    title: 'שליחה מהחשבון האישי שלך',
    text: 'המיילים יוצאים מכתובת ה-Gmail הפרטית שלך, כך שהם מגיעים באופן אמין ומוכר לנמענים שלך.',
  },
  {
    icon: Shield,
    title: 'אבטחה מלאה מול Google',
    text: 'החיבור מאומת על ידי Google — האתר אינו מקבל ואינו שומר את סיסמת האימייל שלך.',
  },
  {
    icon: FileText,
    title: 'טיוטות, תבניות והיסטוריה',
    text: 'שמור עיצובים לשימוש חוזר, נהל טיוטות ועקוב אחר כל המיילים ששלחת במקום אחד.',
  },
];

const OPTIONS = [
  { to: '/EmailDesigner?new=1', icon: Plus, label: 'מייל חדש', desc: 'התחל לעצב מייל חדש מאפס או מתבנית' },
  { to: '/EmailDrafts', icon: FileText, label: 'הטיוטות שלי', desc: 'המשך לערוך מיילים ששמרת' },
  { to: '/EmailTemplates', icon: LayoutTemplate, label: 'התבניות שלי', desc: 'תבניות שמורות לשימוש חוזר' },
  { to: '/EmailSent', icon: Send, label: 'נשלחו', desc: 'היסטוריית המיילים ששלחת' },
  { to: '/EmailContacts', icon: Users, label: 'אנשי קשר', desc: 'רשימת תפוצה אישית שמורה לשליחה' },
];

function OptionsGrid() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {OPTIONS.map((o) => {
        const Icon = o.icon;
        return (
          <Link
            key={o.to}
            to={o.to}
            className="group relative bg-teal-600 rounded-2xl p-5 flex flex-col items-start gap-3 shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden"
          >
            <span className="absolute inset-0 bg-teal-700 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <Icon className="w-6 h-6" />
            </div>
            <div className="relative">
              <div className="flex items-center gap-1.5 text-white font-bold">
                {o.label}
                <ArrowLeft className="w-4 h-4 text-white transition-transform group-hover:-translate-x-1" />
              </div>
              <p className="text-teal-50 text-xs mt-1 leading-relaxed">{o.desc}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function EmailDesignerHome() {
  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {/* Hero */}
      <div className="bg-gradient-to-b from-teal-50 to-slate-50 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-teal-600 text-white shadow-lg mb-6">
            <Mail className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 mb-4">מעצב המיילים</h1>
          <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            מערכת חדשנית ומתקדמת ליצירת מיילים מעוצבים ומקצועיים. כל מייל שתשלח יוצא
            <span className="font-bold text-teal-700"> ישירות מתוך כתובת האימייל הפרטית שלך</span> —
            כך שהוא מגיע לנמענים באופן אמין ואישי.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 -mt-6 relative z-10">
        <OptionsGrid />
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-12">
        {/* Benefits */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1.5">{b.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{b.text}</p>
              </div>
            );
          })}
        </div>

        {/* Security highlight */}
        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-start gap-5">
          <div className="w-12 h-12 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center flex-shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold mb-2">חיבור פשוט, מאובטח ומאומת מול Google</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              החיבור ל-Gmail נעשה ישירות מול Google בתהליך מאובטח ומאומת. האתר
              <span className="text-white font-semibold"> אינו מקבל ואינו שומר את סיסמת האימייל שלך</span>,
              ואינו יכול לגשת לחשבון של משתמש אחר. לאחר חיבור חד-פעמי תוכל לעצב, לשמור ולשלוח
              מיילים מעוצבים ישירות מחשבון האימייל האישי שלך.
            </p>
          </div>
        </div>

        {/* Options */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">בחר כיצד להמשיך</h2>
          <p className="text-slate-500 text-sm mb-6">כל אפשרויות מעצב המיילים במקום אחד.</p>
          <OptionsGrid />
        </div>
      </div>
      <FaqSection items={FAQ_EMAIL_DESIGNER} className="!pt-4" />
    </div>
  );
}