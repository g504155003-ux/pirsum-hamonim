import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Sparkles, X, Wand2, Send } from 'lucide-react';

const STORAGE_KEY = 'email_designer_promo_shown_v1';

export default function EmailDesignerPromoBanner({ user }) {
  const [show, setShow] = useState(false);
  const [isOwner, setIsOwner] = useState(null);

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY)) return;
    let cancelled = false;

    const checkOwner = async () => {
      try {
        if (!user) { if (!cancelled) setIsOwner(false); return; }
        const res = await base44.entities.Business.filter(
          { $or: [{ owner_email: user.email }, { created_by_id: user.id }] },
          '-created_date',
          1
        );
        if (!cancelled) setIsOwner(Array.isArray(res) && res.length > 0);
      } catch {
        if (!cancelled) setIsOwner(false);
      }
    };

    checkOwner();
    const timer = setTimeout(() => {
      if (cancelled) return;
      // בטלפון לא מציגים חלון נוסף לפני שבאנר העוגיות נסגר
      const isMobile = window.matchMedia('(max-width: 767px)').matches;
      if (isMobile && !localStorage.getItem('pirsum_hamonim_cookie_consent')) return;
      setShow(true);
    }, 8000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [user]);

  useEffect(() => {
    if (show) sessionStorage.setItem(STORAGE_KEY, '1');
  }, [show]);

  if (!show || isOwner === null || isOwner === true) return null;

  const dismiss = () => setShow(false);

  const go = () => {
    if (user) {
      window.location.href = '/EmailDesignerHome';
    } else {
      base44.auth.redirectToLogin('/EmailDesignerHome');
    }
  };

  return (
    <div dir="rtl" className="fixed inset-x-4 bottom-[76px] z-[45] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:z-[60] sm:max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="relative bg-white rounded-2xl shadow-2xl border border-teal-200 overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-l from-teal-400 to-teal-600" />
        <button
          onClick={dismiss}
          className="absolute top-2 left-2 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="סגור"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="p-5 pt-6">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white flex items-center justify-center shadow-md">
              <Wand2 className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
              חדש במערכת
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1.5">
            מעצב המיילים החדש שלנו
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            מערכת מתקדמת ליצירה ושליחה של מיילים מעוצבים בעיצוב אישי — גרירת בלוקים, תבניות מוכנות ושליחה ישירות מה-Gmail שלך. נסה את זה עכשיו, בחינם.
          </p>
          <div className="flex items-center gap-2">
            <Button
              onClick={go}
              className="flex-1 bg-teal-600 hover:bg-teal-700 gap-2 font-bold"
            >
              <Sparkles className="w-4 h-4" />
              כניסה למעצב המיילים
            </Button>
          </div>
          <p className="text-xs text-slate-500 mt-3 flex items-center gap-1">
            <Send className="w-3 h-3" />
            שליחה מה-Gmail האישי שלך · ללא תוספות · בחינם
          </p>
        </div>
      </div>
    </div>
  );
}