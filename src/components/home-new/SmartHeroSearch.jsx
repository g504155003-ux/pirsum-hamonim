import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Loader2 } from 'lucide-react';
import { findBusinesses } from '@/components/service-finder/findBusinesses';
import { Button, Card } from '@/components/ds';
import MicButton from '@/components/service-finder/MicButton';
import BusinessResultsRow from '@/components/service-finder/BusinessResultsRow';

// The hero search: one free-text line, answered by the same search engine the smart assistant uses.

const EXAMPLES = [
  'צריך רואה חשבון לפתיחת עסק',
  'מחפשת גרפיקאית בירושלים לעיצוב הזמנה',
  'יועץ משכנתאות באזור מודיעין',
  'צלם לבר מצווה בבית שמש',
  'מי בונה אתרים לעסק קטן באלעד?',
];
const SHORTCUTS = ['גרפיקאי', 'צלם לאירוע', 'רואה חשבון', 'קייטרינג'];
const IDLE_PLACEHOLDER = 'כתבו במילים שלכם מה אתם מחפשים';

// types and erases the examples in the placeholder; stops while the visitor is using the field
function useTypingPlaceholder(active) {
  const [text, setText] = useState('');
  const [step, setStep] = useState({ example: 0, deleting: false });

  useEffect(() => {
    if (!active) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setText(EXAMPLES[0]);
      return undefined;
    }
    const full = EXAMPLES[step.example % EXAMPLES.length];
    const { deleting } = step;
    let delay = deleting ? 30 : 80;
    if (!deleting && text === full) delay = 1800;
    const timer = setTimeout(() => {
      if (!deleting && text === full) setStep((s) => ({ ...s, deleting: true }));
      else if (deleting && text === '') setStep((s) => ({ example: s.example + 1, deleting: false }));
      else setText(full.slice(0, text.length + (deleting ? -1 : 1)));
    }, delay);
    return () => clearTimeout(timer);
  }, [active, text, step]);

  return active ? text : IDLE_PLACEHOLDER;
}

export default function SmartHeroSearch() {
  const [value, setValue] = useState('');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState('');
  const resultsRef = useRef(null);
  const placeholder = useTypingPlaceholder(!focused && !value);

  const { data: result, isFetching, isError, refetch } = useQuery({
        queryKey: ['business-finder-72', query],
        enabled: !!query,
        staleTime: 60000,
        refetchOnWindowFocus: false,
        retry: false,
        queryFn: () => findBusinesses(query),
    });
    const ids = result?.ids;


  useEffect(() => {
    if (query) resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [query, ids]);

  const run = (text) => {
    const clean = text.trim().slice(0, 200);
    if (!clean) {
      setMessage('כתבו מה לחפש');
      return;
    }
    setMessage('');
    setValue(clean);
    if (clean === query) refetch();
    else setQuery(clean);
  };

  const openAssistant = () => {
    window.dispatchEvent(new CustomEvent('open-assistant', { detail: { query, ids: ids || [] } }));
  };

  return (
    <>
      {/* same height as when the category chips sat under the search, with the search centered vertically */}
      <div className="relative px-4 pb-11 pt-[68px] md:py-[88px] lg:px-10 lg:py-24">
        {/* the bag: rounded yellow trapezoid, wide at the top and narrower at the bottom (Figma 333:331) */}
        <div aria-hidden className="absolute inset-0 origin-top rounded-[48px] bg-[var(--ds-yellow)] shadow-[var(--ds-shadow-raised)] [transform:perspective(1100px)_rotateX(7deg)]" />
        <div className="relative">
          <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); run(value); }}
            className="mx-auto flex max-w-[860px] flex-wrap items-center gap-2 rounded-[var(--ds-r-lg)] bg-white p-3 shadow-[var(--ds-shadow-card)]"
          >
            <MicButton
              className="h-11 w-11 shrink-0 rounded-full"
              iconClassName="h-5 w-5"
              onTranscribed={run}
              onError={setMessage}
            />
            <input
              value={value}
              onChange={(e) => { setValue(e.target.value); setMessage(''); }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={placeholder}
              maxLength={200}
              enterKeyHint="search"
              aria-label="חיפוש חופשי של עסק, מוצר או שירות"
              className="h-11 min-w-0 flex-1 bg-transparent px-2 text-[16px] outline-none"
            />
            <Button type="submit" size="lg" pill={false} className="w-full md:w-auto">
              <Search className="h-4 w-4" />מצאו לי
            </Button>
          </form>
          {message && <p role="alert" className="mt-2 text-center text-[14px] font-semibold text-[var(--ds-blue)]">{message}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {SHORTCUTS.map((s) => (
              <button key={s} type="button" onClick={() => run(s)} className="rounded-full bg-white/80 px-4 py-1.5 text-[14px] text-[var(--ds-blue)] hover:bg-white">
                {s}
              </button>
            ))}
            <Link to="/Search" className="px-2 text-[14px] font-semibold text-[var(--ds-blue)] underline">
              חיפוש לפי אזור ותחום
            </Link>
          </div>
        </div>
      </div>

      {query && (
        <div ref={resultsRef} aria-live="polite" className="mt-8 scroll-mt-28">
          <Card className="p-4 lg:p-6">
            <p className="mb-3 text-[15px] font-bold text-[var(--ds-blue)]">תוצאות עבור: {query}</p>
            {isFetching ? (
              <p role="status" className="flex items-center gap-2 text-[15px] text-[var(--ds-ink-muted)]">
                <Loader2 className="h-4 w-4 animate-spin" /> מחפש עסקים מתאימים...
              </p>
            ) : isError ? (
              <div role="alert" className="flex flex-wrap items-center gap-3 text-[15px]">
                החיפוש לא הצליח כרגע.
                <Button size="sm" variant="outline" onClick={() => refetch()}>ניסיון נוסף</Button>
              </div>
            ) : ids?.length ? (
              <BusinessResultsRow key={query} ids={ids} matches={result.matches} partial={result.partial} offerEmail />
            ) : (
              <p className="text-[15px]">{result?.clarification || 'לא נמצאו עסקים מתאימים. כדאי לנסח אחרת, או להמשיך עם העוזר החכם.'}</p>
            )}
            {!isFetching && (
              <Button size="sm" variant="soft" className="mt-4" onClick={openAssistant}>להמשך שיחה עם העוזר החכם</Button>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
