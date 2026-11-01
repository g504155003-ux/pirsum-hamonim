import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
export function useReminderRecipients(active, savedIds = null) {
  const [options,setOptions]=useState([]);
  const [selected,setSelected]=useState([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  const savedKey=JSON.stringify(savedIds);
  useEffect(()=>{
    if(!active) return;
    let cancelled=false;
    setLoading(true);setError('');setOptions([]);setSelected([]);
    base44.functions.invoke('manageTzintukRecipients',{action:'reminder_options',calendar_id:'primary'})
      .then(res=>{
        const data=res?.data ?? res;
        if(data?.error) throw new Error(data.error);
        if(cancelled) return;
        const available=data.options || [];
        setOptions(available);
        setSelected(savedIds ? savedIds.filter(id=>available.some(x=>x.id===id)) : available.map(x=>x.id));
      }).catch(()=>{if(!cancelled)setError('לא ניתן לטעון את מספרי הטלפון. נסה שוב.');})
      .finally(()=>{if(!cancelled)setLoading(false);});
    return ()=>{cancelled=true;};
    // savedKey keeps equivalent persisted selections from resetting user edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[active,savedKey,retry]);
  return {options,selected,setSelected,loading,error,retry:()=>setRetry(x=>x+1),ready:!loading && !error && selected.length>0};
}
export default function ReminderRecipients({state,disabled=false}) {
  return <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3" disabled={disabled}>
    <legend className="px-1 text-sm font-medium">באילו טלפונים לקבל צינתוק?</legend>
    <p className="text-xs text-slate-500">ניתן לבחור מספר אחד או כמה מספרים לאירוע זה.</p>
    {state.loading && <p className="text-sm" role="status">טוען מספרי טלפון…</p>}
    {state.error && <div role="alert" className="text-sm text-red-700">{state.error} <button type="button" className="underline" onClick={state.retry}>נסה שוב</button></div>}
    {!state.loading && !state.error && !state.options.length && <p className="text-sm text-amber-800">אין מספרים מאומתים זמינים. יש להשלים הרשמה בהגדרות הצינתוקים.</p>}
    {state.options.map(option=><label key={option.id} className="flex items-center gap-2 text-sm cursor-pointer">
      <input type="checkbox" checked={state.selected.includes(option.id)} onChange={e=>state.setSelected(ids=>e.target.checked?[...ids,option.id]:ids.filter(id=>id!==option.id))} />
      <span>{option.label} — <bdi dir="ltr">{option.phone}</bdi></span>
    </label>)}
    {!state.loading && state.options.length>0 && !state.selected.length && <p role="alert" className="text-xs text-red-700">יש לבחור לפחות מספר אחד.</p>}
  </fieldset>;
}
