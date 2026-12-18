import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

const isBusinessActiveSubscription = (business) => {
    if (!business?.is_active) return false;
    let end = null;
    if (business.publishing_end_date) end = new Date(business.publishing_end_date);
    if ((!end || isNaN(end.getTime())) && business.payment_plan === 'premium' &&
        business.payment_status === 'paid' && business.payment_date && business.payment_months) {
        end = new Date(business.payment_date);
        end.setMonth(end.getMonth() + Number(business.payment_months));
    }
    if ((!end || isNaN(end.getTime())) && business.current_month_start_date) {
        const start = new Date(business.current_month_start_date);
        const earned = (business.recipients_history || []).filter(r =>
            r?.sent_date && new Date(r.sent_date) >= start).length;
        end = addDays(start, Math.floor(earned / 7) * 30 + 1);
    }
    return !!end && !isNaN(end.getTime()) && differenceInDays(end, new Date()) > 0;
};

export async function eligibleCatalog(api){
  const rows=new Map()
  for(let offset=0;;offset+=500){
   const page=await api.entities.Business.filter({is_active:true,is_draft:{$ne:true}},'-created_date',500,offset,
    ['id','name','description','detailed_description','categories','main_category','sub_category','locations','addresses','is_active','is_draft','publishing_end_date','payment_plan','payment_status','payment_date','payment_months','current_month_start_date','recipients_history'])
   if(!Array.isArray(page))throw Error('invalid catalogue')
   const before=rows.size
   for(const d of page)rows.set(d.id,d)
   if(page.length<500)break
   if(rows.size===before)throw Error('pagination stalled')
  }
  return [...rows.values()].filter(d=>!d.is_draft&&isBusinessActiveSubscription(d))
}

