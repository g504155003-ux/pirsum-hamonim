import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createBusinessUrl } from '@/components/business/businessSlug';

const SAMPLES = [
  'אני מחפש מי שיעזור לי להוציא לאור ספר קודש',
  'אני מחפש מעמד ספרים בירושלים, לא בית דפוס',
  'מחפש יועץ משכנתאות בבני ברק',
  'מחפש מגשי פירות מעוצבים',
];

export default function AdminSearchLab() {
  const [access, setAccess] = useState('checking');
  const [version,setVersion]=useState('73');
  const [mode, setMode] = useState('search');
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    base44.auth.me()
      .then(user => { if (alive) setAccess(user?.role === 'admin' ? 'admin' : 'forbidden'); })
      .catch(() => { if (alive) setAccess('forbidden'); });
    return () => { alive = false; };
  }, []);

  async function runSearch(e) {
    e?.preventDefault();
    const term = query.trim().slice(0, 350);
    if (!term || busy || access !== 'admin') return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      if (mode === 'search') {
        const started = performance.now();
        const response = version === '2' ? await base44.functions.invoke('smartSearchV2', { query: term }) : await base44.functions.invoke('smartSearchV'+version, { query: term });
        const data = response?.data;
        if (response?.status >= 400 || data?.search_version !== (version === '5' ? 2 : Number(version)) || !Array.isArray(data?.results)) {
          throw new Error('גרסת מנוע החיפוש אינה זמינה. אין להציג תוצאות לא מאומתות.');
        }
        const first = Math.round(performance.now()-started);
        if (['73','8'].includes(version) && data.can_expand) {
          const seen = new Set(data.results.map(x=>x.id));
          try {
            const {data: extra} = await base44.functions.invoke('smartSearchV'+version, {query:term, phase:'more', seen:[...seen]});
            if (extra?.search_version !== Number(version) || !Array.isArray(extra.results)) throw Error();
            data.results = data.results.concat(extra.results.filter(b=>!seen.has(b.id)&&seen.add(b.id))).slice(0,20);
            data.partial ||= extra.partial;
          } catch { data.partial = true; }
        }
        setResult({ type: 'search', version, first, elapsed: Math.round(performance.now()-started), partial:data.partial, clarification:data.clarification, businesses: data.results, content: null, keywords: data.keywords || [] });
      } else {
        const requestMessages = [...messages, { role: 'user', content: term }];
        const response = await base44.functions.invoke('agentSearchV2', {
          mode: 'search',
          messages: requestMessages.slice(-12),
        });
        const data = response?.data;
        if (response?.status >= 400 || !data || data.error) {
          throw new Error(data?.error || 'העוזר החכם אינו זמין כרגע.');
        }
        setMessages([...requestMessages, { role: 'assistant', content: data.content || '' }]);
        setResult({ type: 'assistant', content: data.content || '', businesses: data.related_businesses || [],
          resolvedQuery: data.resolved_query || '' });
      }
    } catch (err) {
      setError(err?.message || 'החיפוש נכשל');
    } finally {
      setBusy(false);
      setQuery('');
    }
  }

  if (access === 'checking') {
    return <div dir="rtl" className="p-10 text-center">בודק הרשאת מנהל...</div>;
  }
  if (access !== 'admin') {
    return <div dir="rtl" className="p-10 text-center text-red-700">אין הרשאת מנהל למעבדת החיפוש.</div>;
  }

  return <main dir="rtl" className="container mx-auto max-w-5xl p-5 md:p-10 space-y-6">
    <header className="space-y-2">
      <p className="text-sm text-amber-700 font-bold">ניסוי מוגבל למנהל • אינו משנה את החיפוש הציבורי</p>
      <h1 className="text-2xl md:text-3xl font-extrabold">מעבדת חיפוש חכם</h1>
      <p className="text-slate-600">בדיקה על מאגר העסקים האמיתי באמצעות AI המובנה של Base44. אין כאן שליחת הודעות או עדכון נתונים.</p>
    </header>

    <section className="bg-white rounded-2xl border p-5 space-y-4">
      <div role="group" aria-label="מצב בדיקה" className="flex gap-3 flex-wrap">
        <button type="button" disabled={busy} onClick={() => { setMode('search'); setResult(null); }}
          className={`px-4 py-2 rounded-lg border ${mode === 'search' ? 'bg-teal-700 text-white' : 'bg-white'}`}>בדיקת מנוע</button>
        <button type="button" disabled={busy} onClick={() => { setMode('assistant'); setResult(null); }}
          className={`px-4 py-2 rounded-lg border ${mode === 'assistant' ? 'bg-teal-700 text-white' : 'bg-white'}`}>שיחה ישנה V2</button>
        {mode === 'assistant' && <button type="button" onClick={() => {setMessages([]); setResult(null); }}
          className="px-4 py-2 rounded-lg border">התחל שיחה חדשה</button>}
      </div>
      {mode === 'search' && <label className="flex gap-3 items-center">גרסת מנוע
        <select value={version} disabled={busy} className="border rounded-lg px-4 py-2" onChange={e=>{setVersion(e.target.value);setResult(null);setError('')}}>
          {['8','73','72','7','6','5','2'].map(v=><option key={v} value={v}>{v==='73'?'V7.3':v==='72'?'V7.2':v==='7'?'V7.1':'V'+v}</option>)}
        </select></label>}
      {mode === 'search' && <div className="flex flex-wrap gap-2">{SAMPLES.map(text =>
        <button key={text} type="button" className="rounded-lg bg-slate-100 text-sm px-3 py-2 hover:bg-slate-200"
          onClick={() => setQuery(text)}>{text}</button>)}</div>}
      <form onSubmit={runSearch} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="lab-query" className="sr-only">בקשת חיפוש</label>
        <input id="lab-query" value={query} onChange={e => setQuery(e.target.value)}
          placeholder={mode === 'assistant' ? 'שאל שאלה או עדכן את הדרישה...' : 'תאר מה אתה מחפש...'}
          maxLength={350} className="flex-1 min-w-0 border rounded-lg px-4 py-3" />
        <button type="submit" disabled={busy || !query.trim()}
          className="rounded-lg bg-teal-700 text-white px-6 py-3 disabled:opacity-50">
          {busy ? 'מחפש...' : 'בדוק חיפוש V'+(mode==='search'?(version==='73'?'7.3':version==='72'?'7.2':version==='7'?'7.1':version):'2')}</button>
      </form>
      {error && <p role="alert" className="text-red-700 bg-red-50 border border-red-100 rounded-lg p-3">{error}</p>}
    </section>

    {mode === 'assistant' && messages.length > 0 && <section className="space-y-3" aria-label="היסטוריית שיחה">
      {messages.map((m,i) => <div key={i} className={`p-3 rounded-xl whitespace-pre-wrap ${m.role === 'user' ? 'bg-teal-50' : 'bg-slate-100'}`}>
        <strong>{m.role === 'user' ? 'גולש' : 'עוזר'}:</strong> {m.content}
      </div>)}
    </section>}

    {result && <section className="space-y-4" aria-label="תוצאות הניסוי">
      <div className="flex justify-between items-center"><h2 className="text-xl font-bold">תוצאות מנוע V{result.version==='73'?'7.3':result.version==='72'?'7.2':result.version==='7'?'7.1':result.version || 2}</h2>
        <span className="text-slate-500">נמצאו {result.businesses?.length || 0} עסקים</span></div>
      {result.elapsed!=null && <p>תשובה ראשונה תוך {result.first} אלפיות שנייה, זמן כולל {result.elapsed} אלפיות שנייה</p>}
      {result.partial && <p role="status">הבדיקה חלקית. יש לאמת את ההתאמות.</p>}
      {result.clarification && <p>{result.clarification}</p>}
      {result.resolvedQuery && <p className="text-sm text-slate-600">כוונה שזוהתה: {result.resolvedQuery}</p>}
      {result.type === 'assistant' && <div className="bg-slate-50 rounded-xl border p-4 whitespace-pre-wrap">{result.content}</div>}
      {result.businesses?.length ? <div className="grid md:grid-cols-2 gap-4">
        {result.businesses.map(b => <article key={b.id} className="border rounded-xl bg-white p-4 space-y-2">
          <h3 className="font-bold text-lg">{b.name}</h3>
          <p className="text-sm text-slate-600">{(b.categories || []).join(' • ')}</p>
          <p className="text-sm">{b.description}</p>
          {b.unverified?.length>0 && <p className="text-amber-800">דורש בירור מול העסק — {b.unverified.join(' · ')}</p>}
          {b.match_reason && <p className="text-sm text-teal-800">סיבת התאמה: {b.match_reason}</p>}
          <p className="text-xs text-slate-500">{(b.locations || []).join(', ')}</p>
          <Link to={createBusinessUrl(b.id,b.name)} className="text-teal-700 underline">כרטיס העסק</Link>
        </article>)}
      </div> : <p className="rounded-lg border p-4">לא נמצאו עסקים שהמנוע אישר כמתאימים לבקשה.</p>}
    </section>}
  </main>;
}