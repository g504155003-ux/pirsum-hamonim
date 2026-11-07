const isPhoneEvent = id => /^c[0-9a-f]{64}$/.test(String(id || ''));
export function calendarReminderGroups(reminders) {
  const map={};
  for(const r of reminders) {
    if(!r.event_id)continue;
    if(isPhoneEvent(r.event_id)) {
      if(!map[r.event_id])map[r.event_id]={...r,phoneOrigin:true,deliveries:[]};
      map[r.event_id].deliveries.push(r);
    } else if(!r.recipient_phone && !r.is_ivr_deferral)map[r.event_id]=r;
  }
  for(const group of Object.values(map)) {
    if(!group.phoneOrigin)continue;
    const live=group.deliveries.filter(r=>r.status!=='cancelled');
    group.status=live.some(r=>r.status==='unknown'||r.yemot_sync_status==='unknown')?'unknown':
      live.some(r=>r.status==='claimed')?'claimed':live.length?'pending':'cancelled';
    group.cancellationPending=group.deliveries.some(r=>r.status==='cancelled' && r.yemot_sync_status==='unknown');
    group.send_at=[...live].sort((a,b)=>String(a.send_at).localeCompare(String(b.send_at)))[0]?.send_at || group.send_at;
  }
  return map;
}
