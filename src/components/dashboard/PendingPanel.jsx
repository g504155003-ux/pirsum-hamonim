import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { getBusinessMonthEnd } from '@/lib/businessSubscriptionUtils';
import { differenceInDays } from 'date-fns';
import { areaLink } from './BusinessAreaNav';

function List({ id, title, empty, items, tone }) {
  return (
    <section id={id} className={`scroll-mt-[calc(var(--area-side-top,5rem)+3.5rem)] rounded-xl border p-5 md:scroll-mt-[var(--area-side-top,5rem)] ${tone}`}>
      <h3 className="mb-3 text-lg font-black text-slate-900">{title}</h3>
      {items.length === 0 ? <p className="text-sm text-slate-500">{empty}</p> : (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.text} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-4 py-3">
              <span className="text-sm font-bold text-slate-800">{it.text}</span>
              {it.to && <Link to={it.to} className="text-sm font-bold text-teal-700 underline">{it.action}</Link>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function PendingPanel({ business }) {
  const id = business.id;
  const { data: recs = [] } = useQuery({
    queryKey: ['businessRecommendations', id],
    queryFn: async () => ((await base44.entities.Recommendation.list('-created_date')) || []).filter((r) => r.business_id === id)
  });
  const { data: articles = [] } = useQuery({
    queryKey: ['businessArticlesStatus', id],
    queryFn: async () => {
      const res = await base44.entities.BusinessArticle.filter({ business_id: id });
      return Array.isArray(res) ? res : res?.items || [];
    }
  });

  const mine = [];
  const admin = [];
  const count = (list, fn) => list.filter(fn).length;

  const recsMine = count(recs, (r) => !r.business_owner_approved && !r.admin_approved);
  if (recsMine) mine.push({ text: `המלצות שממתינות לאישורך: ${recsMine}`, to: areaLink(id, 'recommendations'), action: 'לאישור' });
  const rejected = count(articles, (a) => a.status === 'rejected');
  if (rejected) mine.push({ text: `מאמרים שנדחו וצריכים תיקון: ${rejected}`, to: areaLink(id, 'articles'), action: 'לתיקון' });
  const drafts = count(articles, (a) => a.status === 'draft');
  if (drafts) mine.push({ text: `טיוטות מאמרים שלא נשלחו: ${drafts}`, to: areaLink(id, 'articles'), action: 'להשלמה' });
  if (business.payment_status === 'failed') mine.push({ text: 'התשלום האחרון נכשל', to: areaLink(id, 'plan'), action: 'לתשלום' });
  const end = business.is_active ? getBusinessMonthEnd(business) : null;
  if (end) {
    const days = differenceInDays(end, new Date());
    if (days <= 0) mine.push({ text: 'תוקף הפרסום פג', to: areaLink(id, 'send'), action: 'לחידוש' });
    else if (days <= 7) mine.push({ text: `תוקף הפרסום מסתיים בעוד ${days} ימים`, to: areaLink(id, 'send'), action: 'להארכה' });
  }

  if (!business.is_active) admin.push({ text: 'העסק ממתין לאישור או לפרסום' });
  if (business.has_pending_changes) admin.push({ text: 'שינויים בפרטי העסק ממתינים לאישור' });
  const recsAdmin = count(recs, (r) => r.business_owner_approved && !r.admin_approved);
  if (recsAdmin) admin.push({ text: `המלצות שאישרת וממתינות לאישור סופי: ${recsAdmin}` });
  const waitingArticles = count(articles, (a) => a.status === 'pending');
  if (waitingArticles) admin.push({ text: `מאמרים שממתינים לאישור: ${waitingArticles}`, to: areaLink(id, 'articles'), action: 'לצפייה' });
  const emails = (business.pending_recipients_to_send || []).filter((e) => !String(e).includes('@system') && !String(e).startsWith('free-virtual-')).length;
  if (emails) admin.push({ text: `נמענים שממתינים לשליחה: ${emails}` });

  return (
    <div className="mb-8 space-y-4">
      <List id="sec-mine" title="ממתין לטיפולך" empty="אין כרגע דברים שמחכים לך." items={mine} tone="border-amber-200 bg-amber-50/50" />
      <List id="sec-admin" title="ממתין לאישור מנהל האתר" empty="אין כרגע דברים שממתינים לאישור." items={admin} tone="border-slate-200 bg-slate-50" />
    </div>
  );
}
