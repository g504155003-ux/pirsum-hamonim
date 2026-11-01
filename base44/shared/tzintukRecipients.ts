import { normalizePhoneIL, SETTING_KEYS, isInQuietHours, isWithinWindow } from './tzintuk.ts';
import { yemotApiCall, createRunTzintukTask, removeYemotTask } from './tzintukTasks.ts';
export const rows = page => Array.isArray(page) ? page : (page?.items || []);
export async function personalList(phone) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizePhoneIL(phone)));
  return 'PH' + [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24);
}
export async function verifyPersonalList(list, phone) {
  const result = await yemotApiCall('TzintukimListManagement', {action:'getlistEnteres', TzintukimList:String(list)});
  if (!result.ok) return false;
  const members = rows(result.data?.enteres).filter(x=>[true,1,'1','true'].includes(x.active));
  return members.length === 1 && normalizePhoneIL(members[0].phone) === normalizePhoneIL(phone);
}
export async function scheduleRecipient(service, reminder, recipient) {
  // Store a provider-owned intent BEFORE any network operation; retries cannot fall into the dispatcher.
  const previous = rows(await service.entities.TzintukReminder.filter({
    parent_reminder_id:reminder.id, recipient_id:recipient.id, is_ivr_deferral:{$ne:true},
  }, {limit:50})).find(x=>['pending','claimed','unknown'].includes(x.status));
  if (previous) {
    if (previous.yemot_sync_status === 'unknown') return {ok:false, error:'תזמון קודם טרם הוכרע'};
    if (previous.yemot_task_id) {
      const cancelled = await removeYemotTask(previous.yemot_task_id);
      if (!cancelled.ok) return {ok:false,error:'ביטול התזמון הקודם טרם אומת'};
    }
    await service.entities.TzintukReminder.update(previous.id,{status:'cancelled',yemot_sync_status:'disabled'});
  }
  const copy = {};
  for (const key of ['user_id','user_email','calendar_id','event_id','occurrence_id','event_title','event_description','event_location','event_start','event_end','all_day','minutes_before','send_at','version']) copy[key]=reminder[key] ?? null;
  const child = await service.entities.TzintukReminder.create({...copy,parent_reminder_id:reminder.id,recipient_id:recipient.id,
    recipient_phone:recipient.phone,recipient_list:recipient.yemot_list,is_ivr_deferral:false,status:'pending',scheduling_path:'yemot',yemot_sync_status:'unknown'});
  const toggles = rows(await service.entities.SystemSetting.filter({key:{$in:[SETTING_KEYS.SIMULATION,SETTING_KEYS.GLOBAL_STOP,SETTING_KEYS.BILLING_STOP]}},{limit:10}));
  const sim = toggles.find(x=>x.key===SETTING_KEYS.SIMULATION)?.is_enabled !== false;
  const stop = toggles.some(x=>x.key!==SETTING_KEYS.SIMULATION && x.is_enabled);
  if (sim || stop) {
    await service.entities.TzintukReminder.update(child.id,{status:sim?'simulated':'skipped_disabled',yemot_sync_status:null});
    return {ok:false,simulation:sim,error:sim?'מצב הדמיה':'השירות עצור'};
  }
  if (!await verifyPersonalList(recipient.yemot_list,recipient.phone)) {
    await service.entities.TzintukReminder.update(child.id,{status:'failed',yemot_sync_status:'error',yemot_sync_error:'רשימת הנמען לא אומתה'});
    return {ok:false,error:'רשימת הנמען לא אומתה'};
  }
  const result = await createRunTzintukTask({description:'Tzrem:'+child.id,sendAtISO:child.send_at,list:recipient.yemot_list});
  await service.entities.TzintukReminder.update(child.id,{
    yemot_task_id:result.taskId || null,yemot_sync_status:result.ok?'ok':result.inconclusive?'unknown':'error',
    yemot_sync_error:result.error || null,yemot_scheduled_at:result.ok?child.send_at:null,
    status:result.ok || result.inconclusive?'pending':'failed'});
  return {ok:result.ok,error:result.error || null};
}
export async function fanoutRecipients(service, reminder) {
  const recipients = rows(await service.entities.TzintukRecipient.filter({user_id:reminder.user_id,status:'active',phone_verified:true,membership_verified:true},{limit:20}));
  const settings = rows(await service.entities.TzintukSettings.filter({user_id:reminder.user_id},{limit:1}))[0];
  const results = [];
  for (const recipient of recipients) {
    if ((Array.isArray(reminder.selected_recipient_ids) && !reminder.selected_recipient_ids.includes(recipient.id)) || recipient.calendar_id !== reminder.calendar_id || normalizePhoneIL(recipient.phone) === normalizePhoneIL(settings?.phone)) continue;
    results.push({recipient_id:recipient.id,...await scheduleRecipient(service,reminder,recipient)});
  }
  return results;
}

// Only server-verified numbers belonging to this account/calendar can be selected.
export async function reminderRecipientOptions(service, userId, calendarId='primary') {
 const settings=rows(await service.entities.TzintukSettings.filter({user_id:userId},{limit:1}))[0];
 const recipients=rows(await service.entities.TzintukRecipient.filter({user_id:userId,status:'active',phone_verified:true,membership_verified:true},{limit:20}));
 const options=[];
 if(settings?.phone_verified && settings?.list_membership_verified && settings?.service_enabled)
  options.push({id:'owner',phone:normalizePhoneIL(settings.phone),label:'הטלפון הראשי'});
 for(const r of recipients) if(r.calendar_id===calendarId && !options.some(x=>x.phone===normalizePhoneIL(r.phone)))
  options.push({id:r.id,phone:normalizePhoneIL(r.phone),label:r.label || 'טלפון נוסף'});
 return options;
}
export function validateRecipientSelection(ids, options) {
 if(!Array.isArray(ids) || !ids.length || ids.some(id=>typeof id!=='string' || !options.some(x=>x.id===id)))
  throw new Error('יש לבחור לפחות מספר טלפון מאומת אחד מתוך החשבון והיומן שלך');
 return [...new Set(ids)];
}
