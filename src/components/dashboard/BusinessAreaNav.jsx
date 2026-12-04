import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const ITEMS = [
  ['home', 'ראשי'], ['plan', 'מסלול פרסום'], ['send', 'שליחת פרסום / המלצה'], ['promo', 'פרסום מבצע'],
  ['articles', 'מאמרים וטיפים'], ['edit', 'עריכת פרטים'], ['landing-pages', 'דפי נחיתה'], ['messages', 'הודעות מלקוחות'],
  ['recommendations', 'המלצות'], ['stats', 'נתוני חשיפה'], ['notifications', 'התראות מערכת']
];

export const areaLink = (businessId, key) => {
  if (key === 'home') return `/Dashboard?business=${businessId}`;
  if (key === 'articles') return `/MyArticles?businessId=${businessId}`;
  return `/my-business/${businessId}/${key}`;
};

// top menu of the personal area + business selector
export default function BusinessAreaNav({ businessId, active }) {
  const navigate = useNavigate();
  const { data: user } = useQuery({ queryKey: ['currentUser'], queryFn: () => base44.auth.me(), retry: false, staleTime: 60000 });
  const { data } = useQuery({
    queryKey: ['userBusinesses'],
    queryFn: async () => (await base44.functions.invoke('getUserBusinessesLight')).data ?? [],
    enabled: !!user
  });
  const businesses = (Array.isArray(data) ? data : []).filter((b) => !b.is_draft || b.is_active);
  const { data: recs = [] } = useQuery({
    queryKey: ['businessRecommendations', businessId],
    queryFn: async () => ((await base44.entities.Recommendation.list('-created_date')) || []).filter((r) => r.business_id === businessId),
    enabled: !!user && !!businessId
  });
  const waiting = recs.filter((r) => !r.business_owner_approved && !r.admin_approved).length;
  if (!user || !businessId) return null;

  return (
    <div className="mb-6" dir="rtl">
      {businesses.length > 1 && (
        <label className="mb-3 flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
          העסק:
          <select
            value={businessId}
            onChange={(e) => navigate(areaLink(e.target.value, active || 'home'))}
            className="h-11 max-w-full rounded-lg border border-slate-300 bg-white px-3">
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
      )}
      <nav aria-label="תפריט האזור האישי" className="flex gap-1.5 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible">
        {ITEMS.map(([key, label]) => (
          <Link
            key={key}
            to={areaLink(businessId, key)}
            aria-current={active === key ? 'page' : undefined}
            className={`flex min-h-[44px] flex-none items-center justify-center gap-2 rounded-lg border px-4 text-sm font-bold md:flex-auto ${active === key ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50'}`}>
            {label}
            {key === 'recommendations' && waiting > 0 && (
              <span className="rounded-full bg-amber-400 px-2 text-xs text-amber-950">{waiting}</span>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}
