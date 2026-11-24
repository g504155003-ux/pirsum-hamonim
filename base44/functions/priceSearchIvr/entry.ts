import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {secrets} from 'base44:runtime';
import {sanitizeYemotText} from '../../shared/tzintuk.ts';
import {transcribeIvrRecording} from '../../shared/ivrTranscription.ts';
import {priceRpc} from '../../shared/priceApi.js';

const mishnat = '5144744100002';
const menu = 'לחיפוש מוצר בקול הקישו 1, להקלדת ברקוד 2, לחיפוש במשנת יוסף 3, לתפריט הראשי 0';
const products = 'לשמיעת המחירים הקישו 1, למוצר הבא 2, לחיפוש חדש 4, לתפריט הראשי 0';
const prices = 'לרשת הבאה הקישו 1, למוצר הבא 2, לחזרה על המחיר 3, לחיפוש חדש 4, לתפריט הראשי 0';
const send = value => new Response(value,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
const speech = value => 't-'+sanitizeYemotText(value);
function ask(field,message,format) {
  return send('read='+speech(message)+'='+field+','+format);
}
const choose = (field,msg,keys) => ask(field,msg,'no,1,1,7,NO,yes,no,,'+keys);
const start = n => choose('Ph'+n,menu,'0123');
function money(value) {
  const cents=Math.round(Number(value)*100);
  return Math.floor(cents/100)+' שקלים'+(cents%100?' ו '+cents%100+' אגורות':'');
}
function saleNote(chain) {
  if(chain.kind!=='weekly_sale') return '';
  const day=new Date(String(chain.price_time||'').slice(0,10)+'T00:00:00Z');
  if(!Number.isFinite(+day)) return 'מכירה שבועית בהזמנה מראש, מועד הסיום לא ידוע';
  day.setUTCDate(day.getUTCDate()+(2-day.getUTCDay()+7)%7);
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Jerusalem'});
  return today>day.toISOString().slice(0,10)?'המכירה נסגרה, זה מחיר המכירה האחרונה':'מכירה שבועית בהזמנה מראש';
}
function describe(chain) {
  const low=Number(chain.min_price), high=Number(chain.max_price);
  const pack=chain.pack_qty && ({kg:'קילוגרם',liter:'ליטר',unit:'יחידות'})[chain.pack_unit];
  return [chain.chain_name,saleNote(chain),chain.item_name,pack?String(chain.pack_qty).replace('.', ' נקודה ')+' '+pack:'',
    high>low?'מחיר מדף לפי סניף, בין '+money(low)+' לבין '+money(high):'מחיר מדף '+money(low)].filter(Boolean).join(', ');
}
export default async function(req) {
  try {
    const p=Object.fromEntries(new URL(req.url).searchParams);
    if(req.method==='POST') Object.assign(p,Object.fromEntries(new URLSearchParams(await req.text())));
    const secret=secrets.get('VOICE_SEARCH_IVR_SECRET');
    if(!secret || p.token!==secret) {
      console.info('price-ivr: authentication rejected');
      return send('id_list_message='+speech('השירות אינו זמין'));
    }
    if(p.hangup==='yes') return send('');
    const extension=String(p.ApiExtension||'').trim().replace(/^\/+|\/+$/g,'');
    if(!['2','8/2','9/2'].includes(extension)) {
      console.info('price-ivr: unexpected extension');
      return send('id_list_message='+speech('הפנייה לשלוחת המחירים התקבלה עם נתיב שגוי'));
    }
    const last=Object.keys(p).map(k=>k.match(/^P([hbrms])([0-9]{1,3})$/)).filter(Boolean).sort((a,b)=>+b[2]-+a[2])[0];
    if(!last) {
      console.info('price-ivr: opening menu sent for '+extension);
      return start(1);
    }
    const [,stage,num]=last, n=+num+1, input=p[last[0]];
    if(n>240) return send('go_to_folder=/2');
    if('hms'.includes(stage) && input==='0') return send('go_to_folder=/');
    if(stage==='h'){
      if(input==='2') return ask('Pb'+n,'הקלידו ברקוד ובסיום הקישו סולמית','no,18,4,12,Digits,yes,no');
      if(input==='1'||input==='3') return ask('Pr'+n,'אמרו שם מוצר, רצוי עם מותג וגודל אריזה, ובסיום הקישו סולמית',',record,/2,,no,no,,1,30');
      return start(n);
    }
    if('ms'.includes(stage) && input==='4') return start(n);
    if(!/^[a-zA-Z0-9_-]{6,130}$/.test(p.ApiCallId||'')) return send('go_to_folder=/');
    const api=createClientFromRequest(req).asServiceRole;
    const db=api.entities.VoiceSearchSession;
    const call_key='prices:'+p.ApiCallId;
    const [row]=await db.filter({call_key},'-created_date',1);
    let state=row?.results?JSON.parse(row.results):null;
    const save=async()=>{const data={call_key,results:JSON.stringify(state),updated_at:new Date().toISOString()};
      if(row) await db.update(row.id,data); else await db.create(data);};
    if(stage==='r'||stage==='b'){
      const weekly=p['Ph'+(+num-1)]==='3';
      const queryKey=stage+num+':'+input;
      if(state?.key!==queryKey){
        if(stage==='r' && !/^\/2\/[a-zA-Z0-9_-]{1,90}\.wav$/i.test(input)) return start(n);
        if(stage==='b' && !/^\d{4,18}$/.test(input)) return start(n);
        const query=stage==='b'?input:await transcribeIvrRecording(api,input);
        if(query.length<2) return choose('Ph'+n,'החיפוש לא נקלט, '+menu,'0123');
        const result=await priceRpc('price_v2_catalog',{p_query:query,p_mode:'search',p_chain:weekly?mishnat:'',
          p_sub_chain:'',p_store:'',p_city:'',p_limit:8,p_offset:0,p_category:'',p_subcategory:''},AbortSignal.timeout(14000));
        if(!Array.isArray(result.results)) throw Error('catalog');
        const items=result.results.filter(x=>stage!=='b'||String(x.barcode)===input).map(x=>({
          name:x.product_name,chains:(x.chains||[]).filter(c=>(!weekly||String(c.chain_id)===mishnat)&&Number(c.min_price)>0).map(describe)
        }));
        if(!items.length) return choose('Ph'+n,'לא נמצא מוצר מתאים, '+menu,'0123');
        state={key:queryKey,items,i:0,j:0,last:0}; await save();
      }
    } else if(!state?.items?.length) return start(n);
    if('ms'.includes(stage) && state.last!==+num){
      if(input==='2'){state.i=(state.i+1)%state.items.length;state.j=0;}
      else if(stage==='s' && input==='1') state.j=(state.j+1)%Math.max(1,state.items[state.i].chains.length);
      state.last=+num; await save();
    }
    const item=state.items[state.i];
    if('ms'.includes(stage)&&input!=='2'){
      if(!item.chains.length) return choose('Pm'+n,'אין מחיר מדף למוצר הזה, '+products,'0124');
      return choose('Ps'+n,item.name+', רשת '+(state.j+1)+' מתוך '+item.chains.length+', '+item.chains[state.j]+', '+prices,'01234');
    }
    return choose('Pm'+n,'מוצר '+(state.i+1)+' מתוך '+state.items.length+', '+item.name+', '+products,'0124');
  } catch {return send('id_list_message='+speech('אירעה תקלה בחיפוש, נסו שוב')+'&go_to_folder=/2');}
}
