import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {normalizePhoneIL,TEST_PHONES} from '../../shared/tzintuk.ts';
import {rows,personalList,verifyPersonalList} from '../../shared/tzintukRecipients.ts';
import {codeHash} from '../../shared/tzintukEnrollment.ts';
export default async function(req){
 try{
  const client=createClientFromRequest(req),user=await client.auth.me().catch(()=>null);
  if(!user)return Response.json({error:'יש להתחבר לאתר'},{status:401});
  const service=client.asServiceRole,body=await req.json().catch(()=>({}));
  const settings=rows(await service.entities.TzintukSettings.filter({user_id:user.id},{limit:1}))[0];
  const phone=normalizePhoneIL(settings?.phone);
  if(!settings || !/^0(?:5\d{8}|[23489]\d{7})$/.test(phone) || TEST_PHONES.includes(phone))
   return Response.json({error:'שמור תחילה מספר טלפון ישראלי תקין בהגדרות'},{status:400});
  let assignment=rows(await service.entities.TzintukListAssignment.filter({user_id:user.id},{limit:1}))[0];
  if(body.action==='begin'){
   const unresolved=await service.entities.TzintukReminder.count({user_id:user.id,yemot_sync_status:'unknown'});
   if(unresolved) return Response.json({error:'יש תזמונים או ביטולים שטרם אומתו. השלם סנכרון ביומן לפני הרשמה מחדש'},{status:409});
   if(settings.registration_expires_at && new Date(settings.registration_expires_at).getTime()>Date.now()+14*60000)
    return Response.json({error:'המתן דקה לפני בקשת קוד נוסף'},{status:429});
   const list=await personalList(phone);
   // Preserve existing, verified pilot assignments. A changed number receives its own personal list.
   if(!assignment)assignment=await service.entities.TzintukListAssignment.create({user_id:user.id,user_email:user.email,yemot_list:list,list_label:'הרשמה עצמאית'});
   else if(!settings.list_membership_verified)assignment=await service.entities.TzintukListAssignment.update(assignment.id,{yemot_list:list,list_label:'הרשמה עצמאית'});
   if(settings.phone_verified && settings.list_membership_verified)return Response.json({already_verified:true});
   const code=String(10000000+(crypto.getRandomValues(new Uint32Array(1))[0]%90000000));
   await service.entities.TzintukSettings.update(settings.id,{phone,phone_verified:false,list_membership_verified:false,service_enabled:false,
    registration_code_hash:await codeHash(code),registration_expires_at:new Date(Date.now()+15*60000).toISOString(),registration_attempts:0});
   return Response.json({code,expires_in_minutes:15,instructions:'חייג מהמספר ששמרת ל־083132324, הקש 7 והזן את הקוד, ואז אשר הרשמה ברשימת הצינתוקים. בסיום חזור לאתר ולחץ בדיקת הרשמה והפעלה.'});
  }
  if(body.action==='verify'){
   if(!settings.phone_verified || !assignment)return Response.json({error:'יש להשלים אימות בקוד באמצעות חיוג לשלוחה 7 מהמספר ששמרת'},{status:400});
   if(!await verifyPersonalList(assignment.yemot_list,phone))return Response.json({error:'טרם נמצאה הרשמה פעילה אישית. חייג שוב לשלוחה 7 ואשר הצטרפות'},{status:400});
   await service.entities.TzintukSettings.update(settings.id,{list_membership_verified:true,verified_at:new Date().toISOString(),service_enabled:true});
   return Response.json({success:true});
  }
  return Response.json({error:'פעולה לא מוכרת'},{status:400});
 }catch{return Response.json({error:'לא הצלחנו להשלים את ההרשמה. נסה שוב מאוחר יותר'},{status:500})}
}
