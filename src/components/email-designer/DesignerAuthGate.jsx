import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Loader2, Lock, LogIn } from 'lucide-react';
import EmailDesignerBackButton from '@/components/email-designer/EmailDesignerBackButton';

export default function DesignerAuthGate({ children }) {
  const [status, setStatus] = useState('checking'); // checking | anonymous | authed

  useEffect(() => {
    base44.auth.isAuthenticated()
      .then((ok) => setStatus(ok ? 'authed' : 'anonymous'))
      .catch(() => setStatus('anonymous'));
  }, []);

  if (status === 'checking') {
    return (
      <div className="flex justify-center py-24" dir="rtl">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (status === 'anonymous') {
    return (
      <div className="max-w-xl mx-auto p-4 md:p-6" dir="rtl">
        <div className="mb-4">
          <EmailDesignerBackButton />
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-8 md:p-10 text-center shadow-sm mt-8">
          <div className="w-16 h-16 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-5">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">נדרשת התחברות</h2>
          <p className="text-slate-500 text-sm leading-relaxed mb-7 max-w-sm mx-auto">
            הטיוטות, התבניות, היסטוריית השליחות ואנשי הקשר הם נתונים אישיים
            השמורים בחשבון שלך. התחבר כדי לצפות בהם — תחזור ישר לדף זה לאחר ההתחברות.
          </p>
          <Button
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
            className="bg-teal-600 hover:bg-teal-700 gap-2 h-11 px-8 text-base font-bold"
          >
            <LogIn className="w-5 h-5" /> התחברות
          </Button>
        </div>
      </div>
    );
  }

  return children;
}