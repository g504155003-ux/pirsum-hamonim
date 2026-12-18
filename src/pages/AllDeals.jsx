import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useHomeFeed } from '@/components/home-new/useHomeFeed';
import { Button, Card, Chip, SectionHead } from '@/components/ds';
import { EMPTY_FILTER, filterActive } from '@/components/PlaceFieldCommunityFilter';
import {
  Shell, DealCard, DEAL_FILTERS, NoMatch, PlaceFieldCommunity, filterDeals, useDealLikes,
} from '@/components/home-new/sections';

// "All new deals" page (the target of the "לכל המבצעים החדשים" button on the home page), in the מ'חדש design.
// Same cards, filters and likes as the home section, without the 6-card limit.

const PAGE_SIZE = 12;

export default function AllDealsPage() {
  const feed = useHomeFeed();
  const [user, setUser] = useState(null);
  const [filter, setFilter] = useState('new');
  const [f, setF] = useState(EMPTY_FILTER);
  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  useEffect(() => {
    document.title = 'כל המבצעים החדשים | פרסום המונים';
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
    m.content = 'כל המבצעים הפעילים של העסקים בקהילה החרדית: הכי חדשים, נגמרים בקרוב ומבצעים אונליין, עם סינון לפי אזור, תחום וקהילה.';
  }, []);

  // changing a filter starts again from the first page
  useEffect(() => { setShown(PAGE_SIZE); }, [filter, f]);

  const list = useMemo(() => filterDeals(feed.deals, filter, f), [feed.deals, filter, f]);
  const { likeState, toggleLike } = useDealLikes(feed, user);

  return (
    <div dir="rtl" className="ds-root min-h-screen bg-white">
      <Shell className="!pb-6 lg:!pb-8">
        <nav aria-label="נתיב" className="ds-xs mb-4 text-[var(--ds-ink-muted)]">
          <Link to="/" className="hover:underline">עמוד הבית</Link>
          <span className="mx-1.5">/</span>
          <span className="text-[var(--ds-ink)]">כל המבצעים החדשים</span>
        </nav>
        <SectionHead
          as="h1"
          title="כל המבצעים"
          highlight="החדשים"
          subtitle={feed.isLoading ? 'טוענים מבצעים…' : `${list.length} מבצעים פעילים`}
          className="mb-6"
        />
        <div className="flex flex-wrap items-center gap-2">
          {DEAL_FILTERS.map(([k, l]) => <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Chip>)}
          <span aria-hidden className="mx-1 h-5 w-px bg-[var(--ds-border-soft)]" />
          <PlaceFieldCommunity feed={feed} value={f} onChange={setF} />
        </div>
      </Shell>

      <Shell className="!pt-0">
        {list.length ? (
          <>
            <div className="ds-swipe grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.slice(0, shown).map((d) => (
                <DealCard key={d.key} d={d} like={d.likeKey ? likeState(d) : null} onLike={() => toggleLike(d)} />
              ))}
            </div>
            {list.length > shown && (
              <div className="mt-8 flex justify-center">
                <Button variant="outline" onClick={() => setShown((n) => n + PAGE_SIZE)}>הצגת עוד מבצעים</Button>
              </div>
            )}
          </>
        ) : filterActive(f) || filter !== 'new' ? (
          <NoMatch onClear={() => { setF(EMPTY_FILTER); setFilter('new'); }} />
        ) : feed.isLoading ? null : (
          <Card tone="soft" className="p-6"><p className="ds-sm font-semibold text-[var(--ds-blue)]">אין כרגע מבצעים פעילים. שווה להציץ שוב בקרוב.</p></Card>
        )}
      </Shell>
    </div>
  );
}
