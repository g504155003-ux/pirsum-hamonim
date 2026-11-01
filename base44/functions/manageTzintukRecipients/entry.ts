import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { normalizePhoneIL, TEST_PHONES } from '../../shared/tzintuk.ts';
import { rows, personalList, verifyPersonalList, reminderRecipientOptions } from '../../shared/tzintukRecipients.ts';
import { removeYemotTask } from '../../shared/tzintukTasks.ts';
export default async function(req) {
 try {
  const client=createClientFromRequest(req), user=await client.auth.me().catch(()=>null);
  if(!user) return Response.json({error:'Unauthorized'},{status:401});
  const service=client.asServiceRole, body=await req.json().catch(()=>({}));
  if(body.action==='reminder_options') return Response.json({options:await reminderRecipientOptions(service,user.id,String(body.calendar_id || 'primary'))});
  const all=()=>service.entities.TzintukRecipient.filter({user_id:user.id},{limit:20});
  if(!body.action || body.action==='list') return Response.json({recipients:rows(await all())});
  if(body.action==='add') {
    const phone=normalizePhoneIL(body.phone), calendar_id=String(body.calendar_id || 'primary');
    if(!/^0(?:5\d{8}|[23489]\d{7})$/.test(phone) || TEST_PHONES.includes(phone)) return Response.json({error:'מספר טלפון ישראלי תקין נדרש'},{status:400});
    const assignment=rows(await service.entities.TzintukListAssignment.filter({user_id:user.id},{limit:1}))[0];
    if(!assignment) return Response.json({error:'נדרש שיוך פיילוט על ידי מנהל'},{status:403});
    const existing=rows(await all());
    if(existing.filter(x=>x.status!=='disabled').length>=10) return Response.json({error:'עד עשרה נמענים בפיילוט'},{status:400});
    if(existing.some(x=>x.phone===phone && x.calendar_id===calendar_id && x.status!=='disabled')) return Response.json({error:'המספר כבר משויך ליומן'},{status:409});
    const recipient=await service.entities.TzintukRecipient.create({user_id:user.id,phone,label:String(body.label||'נמען').slice(0,60),calendar_id,
      yemot_list:await personalList(phone),status:'invited',phone_verified:false,membership_verified:false});
    return Response.json({recipient,instructions:'יש לחייג מהמספר שנוסף לקו 083132324 ולהקיש 7. לאחר ההרשמה לחצו על בדיקת הרשמה.'});
  }
  const recipient=await service.entities.TzintukRecipient.get(body.id).catch(()=>null);
  if(!recipient || recipient.user_id!==user.id) return Response.json({error:'Forbidden'},{status:403});
  if(body.action==='verify') {
    if(!recipient.phone_verified) return Response.json({error:'יש לחייג תחילה מהמספר שנוסף לשלוחה 7'},{status:400});
    const verified=await verifyPersonalList(recipient.yemot_list,recipient.phone);
    if(!verified) return Response.json({error:'לא נמצאה הרשמה פעילה אישית. יש להירשם בשלוחה 7'},{status:400});
    return Response.json({recipient:await service.entities.TzintukRecipient.update(recipient.id,{status:'active',membership_verified:true})});
  }
  if(body.action==='disable') {
    await service.entities.TzintukRecipient.update(recipient.id,{status:'disabled',membership_verified:false});
    const reminders=rows(await service.entities.TzintukReminder.filter({recipient_id:recipient.id,status:{$in:['pending','claimed','unknown']}},{limit:100}));
    let unverified=0;
    for(const r of reminders) {
      const result=r.yemot_task_id?await removeYemotTask(r.yemot_task_id):{ok:r.yemot_sync_status!=='unknown'};
      if(!result.ok) unverified++;
      await service.entities.TzintukReminder.update(r.id,{status:'cancelled',yemot_sync_status:result.ok?'disabled':'unknown'});
    }
    return Response.json({success:true,warning:unverified?'ביטול חלק מהמשימות אצל הספק טרם אומת':null});
  }
  return Response.json({error:'פעולה לא מוכרת'},{status:400});
 } catch { return Response.json({error:'הפעולה נכשלה. נסה שוב מאוחר יותר'},{status:500}); }
}
