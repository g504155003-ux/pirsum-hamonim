import {base44} from '@/api/base44Client';
export async function articleAction(action,params={}){
 const {data}=await base44.functions.invoke('manageBusinessArticle',{action,...params});
 if(data?.error)throw new Error(data.error);
 return data;
}

export function recordArticleUsage(articleId,kind){
 try{let visitorKey=sessionStorage.getItem('article-visitor-key');if(!visitorKey){visitorKey=crypto.randomUUID();sessionStorage.setItem('article-visitor-key',visitorKey);}return base44.functions.invoke('recordArticleUsage',{articleId,kind,visitorKey}).catch(()=>{});}catch{return Promise.resolve();}
}
