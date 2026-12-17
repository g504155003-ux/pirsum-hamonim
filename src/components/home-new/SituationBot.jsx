import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bot, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button, Card, Chip } from '@/components/ds';
import MicButton from '@/components/service-finder/MicButton';
import BusinessResultsRow from '@/components/service-finder/BusinessResultsRow';
import { SITUATIONS, findSituation } from '@/components/home-new/situations';

// the search sometimes comes back empty by mistake, so an empty answer is asked once more
async function searchIds(query) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
        const res = await base44.functions.invoke('agentBusinessSearchV6', { query });
        const ids = (res?.data?.results || []).map((b) => b.id);
        if (ids.length) return ids;
    }
    return [];
}

function Bubble({ children }) {
    return (
        <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]">
                <Bot className="h-5 w-5" />
            </span>
            <p className="ds-h4">{children}</p>
        </div>
    );
}

export default function SituationBot({ intro, onShowNew }) {
    const [text, setText] = useState('');
    const [situationKey, setSituationKey] = useState('');
    const [query, setQuery] = useState('');
    const [message, setMessage] = useState('');
    const situation = SITUATIONS.find((s) => s.key === situationKey);

    const { data: ids, isFetching, isError, refetch } = useQuery({
        queryKey: ['situation-search', query],
        enabled: !!query,
        staleTime: 60_000,
        retry: false,
        queryFn: () => searchIds(query),
    });

    const resultsRef = useRef(null);
    useEffect(() => {
        if (query) resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [query, ids]);

    const run = (value) => {
        const clean = value.trim().slice(0, 200);
        if (clean === query) refetch();
        else setQuery(clean);
    };

    const submit = (value) => {
        const clean = value.trim().slice(0, 200);
        if (!clean) {
            setMessage('כתבו כמה מילים על מה שאתם מתכננים');
            return;
        }
        setMessage('');
        setText(clean);
        const found = findSituation(clean);
        if (found) {
            setSituationKey(found.key);
            setQuery('');
        } else {
            setSituationKey('');
            run(clean);
        }
    };

    const chooseSituation = (key) => {
        setMessage('');
        setSituationKey((current) => (current === key ? '' : key));
        setQuery('');
    };

    const openAssistant = () => {
        window.dispatchEvent(new CustomEvent('open-assistant', { detail: { query, ids: ids || [] } }));
    };

    return (
        <Card tone="cream" className="grid items-center gap-8 p-6 lg:grid-cols-[1fr_1.3fr] lg:p-10">
            <div className="relative">{intro}</div>
            <Card className="flex min-w-0 flex-col gap-4 p-6">
                <Bubble>מה אתם מתכננים?</Bubble>
                <form
                    onSubmit={(e) => { e.preventDefault(); submit(text); }}
                    className="rounded-[var(--ds-r-lg)] border border-slate-200 bg-white p-3"
                >
                    <textarea
                        value={text}
                        onChange={(e) => { setText(e.target.value); setMessage(''); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(text); } }}
                        rows={2}
                        maxLength={200}
                        aria-label="ספרו מה אתם מתכננים"
                        placeholder="למשל: אנחנו מחתנים בן בקרוב..."
                        className="w-full resize-none bg-transparent px-1 text-[16px] outline-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                        <MicButton className="h-11 w-11 shrink-0 rounded-full" iconClassName="h-5 w-5" onTranscribed={submit} onError={setMessage} />
                        <Button type="submit" arrow>כוונו אותי</Button>
                    </div>
                </form>
                {message && <p role="alert" className="text-[14px] font-semibold text-[var(--ds-blue)]">{message}</p>}
                <div className="flex flex-wrap gap-2">
                    {SITUATIONS.map((s) => <Chip key={s.key} active={s.key === situationKey} onClick={() => chooseSituation(s.key)}>{s.label}</Chip>)}
                    <Chip onClick={onShowNew}>לא בטוח/ה — תראו לי חדש</Chip>
                </div>
                {situation && (
                    <div className="flex flex-col gap-3 border-t border-slate-100 pt-4">
                        <Bubble>בדרך כלל צריך. במה מתחילים?</Bubble>
                        <div className="flex flex-wrap gap-2">
                            {situation.services.map(([label, search]) => <Chip key={label} active={search === query} onClick={() => run(search)}>{label}</Chip>)}
                        </div>
                    </div>
                )}
            </Card>

            {query && (
                <div ref={resultsRef} aria-live="polite" className="min-w-0 scroll-mt-28 lg:col-span-2">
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
                            <BusinessResultsRow key={query} ids={ids} offerEmail />
                        ) : (
                            <p className="text-[15px]">לא נמצאו עסקים מתאימים. כדאי לנסח אחרת, או להמשיך עם העוזר החכם.</p>
                        )}
                        {!isFetching && (
                            <Button size="sm" variant="soft" className="mt-4" onClick={openAssistant}>להמשך שיחה עם העוזר החכם</Button>
                        )}
                    </Card>
                </div>
            )}
        </Card>
    );
}
