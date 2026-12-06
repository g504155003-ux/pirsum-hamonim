import {base44} from '@/api/base44Client';
export async function articleAction(action,params={}){
 const {data}=await base44.functions.invoke('manageBusinessArticle',{action,...params});
 if(data?.error)throw new Error(data.error);
 return data;
}

let fingerprintPromise=null;
function getFingerprint(){
 if(!fingerprintPromise)fingerprintPromise=import('@fingerprintjs/fingerprintjs').then((m)=>m.load()).then((fp)=>fp.get()).then((r)=>r.visitorId).catch(()=>null);
 return fingerprintPromise;
}

export function recordArticleUsage(articleId,kind){
 try{
  let visitorKey=sessionStorage.getItem('article-visitor-key');
  if(!visitorKey){visitorKey=crypto.randomUUID();sessionStorage.setItem('article-visitor-key',visitorKey);}
  if(kind==='view'){
   // טביעת אצבע מאפשרת לשרת לזהות את בעל העסק גם כשהוא לא מחובר
   return getFingerprint().then((fingerprint)=>base44.functions.invoke('recordArticleUsage',{articleId,kind,visitorKey,fingerprint})).catch(()=>{});
  }
  return base44.functions.invoke('recordArticleUsage',{articleId,kind,visitorKey}).catch(()=>{});
 }catch{return Promise.resolve();}
}