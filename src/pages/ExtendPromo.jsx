import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const ERRORS = {
  invalid: 'הקישור אינו תקין. אפשר להאריך את המבצע מהאיזור האישי.',
  expired: 'תוקף הקישור פג. אפשר להאריך את המבצע מהאיזור האישי.',
  no_promo: 'לא נמצא מבצע שמור לעסק. אפשר להעלות מבצע חדש מהאיזור האישי.',
  server: 'אירעה שגיאה. אפשר לנסות שוב מהקישור במייל, או להאריך את המבצע מהאיזור האישי.'
};

// הארכת מבצע מקישור במייל: הפעולה מתבצעת בטעינת העמוד
export default function ExtendPromo() {
  const [state, setState] = useState({ loading: true });
  const started = useRef(false);

  useEffect(() => {
    document.title = 'הארכת מבצע - פרסום המונים';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    if (started.current) return () => meta.remove();
    started.current = true;
    const q = new URLSearchParams(window.location.search);
    base44.functions
      .invoke('extendPromoByToken', { b: q.get('b'), d: q.get('d'), e: q.get('e'), s: q.get('s') })
      .then((res) => setState({ loading: false, ...(res?.data || res) }))
      .catch(() => setState({ loading: false, success: false, error: 'server' }));
    return () => meta.remove();
  }, []);

  const businessId = new URLSearchParams(window.location.search).get('b');
  const areaLink = state.success && businessId ? `/my-business/${encodeURIComponent(businessId)}/promo` : '/Dashboard';

  return (
    <div className="container mx-auto px-4 py-16" dir="rtl">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
        {state.loading ? (
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-teal-600" />
        ) : state.success ? (
          <>
            <CheckCircle className="mx-auto mb-4 h-14 w-14 text-teal-600" />
            <h1 className="mb-2 text-2xl font-black text-slate-900">המבצע הוארך</h1>
            <p className="text-slate-600">
              המבצע של <strong>{state.business_name}</strong> יפורסם באתר עד{' '}
              <strong>{new Date(state.expiry).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem' })}</strong>.
            </p>
          </>
        ) : (
          <>
            <AlertCircle className="mx-auto mb-4 h-14 w-14 text-amber-500" />
            <h1 className="mb-2 text-2xl font-black text-slate-900">לא ניתן להאריך את המבצע</h1>
            <p className="text-slate-600">{ERRORS[state.error] || ERRORS.server}</p>
          </>
        )}
        {!state.loading && (
          <Link to={areaLink} className="mt-6 inline-block rounded-lg bg-teal-700 px-6 py-3 font-bold text-white hover:bg-teal-800">
            {state.success ? 'לניהול המבצע באיזור האישי' : 'לאיזור האישי'}
          </Link>
        )}
      </div>
    </div>
  );
}
