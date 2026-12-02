import {base44} from '@/api/base44Client';
export async function articleAction(action,params={}){
 const {data}=await base44.functions.invoke('manageBusinessArticle',{action,...params});
 if(data?.error)throw new Error(data.error);
 return data;
}
