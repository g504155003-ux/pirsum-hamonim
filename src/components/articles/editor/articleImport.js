import {unzipSync,strFromU8} from 'fflate';
import {base44} from '@/api/base44Client';

const escape=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const xml=s=>new DOMParser().parseFromString(s,'application/xml');
const descendants=(el,name)=>Array.from(el?.getElementsByTagNameNS('*',name)||[]);
const child=(el,name)=>Array.from(el?.children||[]).find(n=>n.localName===name);
const attr=(el,name)=>el?.getAttribute('w:'+name)||el?.getAttribute(name);
export async function importArticleHtml(html){
  const doc=new DOMParser().parseFromString(String(html||''),'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,svg,form,link,meta,base,video,audio,button,input').forEach(el=>el.remove());
  for(const el of doc.body.querySelectorAll('*')){
    for(const a of [...el.attributes])if(a.name.startsWith('on')||['srcset','id','contenteditable'].includes(a.name))el.removeAttribute(a.name);
    if(el.tagName==='A'&&!/^(https?:\/\/|mailto:|tel:)/i.test(el.getAttribute('href')||''))el.removeAttribute('href');
  }
  let skipped=0;
  for(const img of [...doc.querySelectorAll('img')].slice(0,30)){
    const src=img.getAttribute('src')||'';
    if(/^data:image\/(png|jpeg|webp|gif);base64,/i.test(src)){
      try{const blob=await(await fetch(src)).blob();if(blob.size>10*1024*1024)throw Error('size');const res=await base44.integrations.Core.UploadPublicFile({file:new File([blob],'imported-image.'+blob.type.split('/')[1],{type:blob.type})});if(!/^https:\/\//i.test(res.file_url))throw Error('url');img.setAttribute('src',res.file_url);}
      catch{img.remove();skipped++;}
    }else if(!/^https:\/\//i.test(src)){img.remove();skipped++;}
  }
  const images=[...doc.querySelectorAll('img')];images.slice(30).forEach(i=>{i.remove();skipped++;});
  return {html:doc.body.innerHTML,skipped};
}
export async function importArticleFile(file){
  if(file.size>8*1024*1024)throw Error('גודל קובץ הייבוא מוגבל ל־8MB.');
  if(/\.html?$/i.test(file.name))return importArticleHtml(await file.text());
  if(!/\.docx$/i.test(file.name))throw Error('יש לבחור קובץ Word מסוג DOCX או HTML.');
  // Restrict expanded files and size before extraction to avoid runaway memory usage.
  let total=0;
  const zip=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{if(!/^word\/(document\.xml|_rels\/document\.xml\.rels|media\/[^/]+)$/.test(f.name))return false;total+=f.originalSize;if(total>40*1024*1024)throw Error('המסמך גדול מדי לאחר חילוץ');return true;}});
  if(!zip['word/document.xml'])throw Error('קובץ Word לא תקין.');
  const doc=xml(strFromU8(zip['word/document.xml']));const body=descendants(doc,'body')[0];
  const rel=zip['word/_rels/document.xml.rels']?xml(strFromU8(zip['word/_rels/document.xml.rels'])):null;
  const links=new Map(descendants(rel,'Relationship').map(n=>[n.getAttribute('Id'),n.getAttribute('Target')]));
  let skipped=0;
  const media=new Map();
  async function renderPara(p){
    let content='';
    const props=child(p,'pPr'), style=attr(child(props,'pStyle'),'val')||'',align=attr(child(props,'jc'),'val');
    for(const run of descendants(p,'r')){
      let t=descendants(run,'t').map(n=>escape(n.textContent)).join('');
      if(descendants(run,'br').length)t+='<br>';
      const rp=child(run,'rPr');
      if(child(rp,'b'))t='<strong>'+t+'</strong>';
      if(child(rp,'i'))t='<em>'+t+'</em>';
      if(child(rp,'u'))t='<u>'+t+'</u>';
      if(child(rp,'strike'))t='<s>'+t+'</s>';
      const color=attr(child(rp,'color'),'val');if(/^[a-f0-9]{6}$/i.test(color||''))t='<span style="color:#'+color+'">'+t+'</span>';
      for(const blip of descendants(run,'blip')){
        const target=links.get(blip.getAttribute('r:embed'));if(!target||!/^media\/[^/]+$/.test(target)){skipped++;continue;}
        try{if(!media.has(target)){
          const bytes=zip['word/'+target],ext=target.split('.').pop().toLowerCase(),mime=({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp'})[ext];if(!bytes||!mime||bytes.length>10*1024*1024)throw Error('image');const result=await base44.integrations.Core.UploadPublicFile({file:new File([bytes],target.split('/').pop(),{type:mime})});if(!/^https:\/\//.test(result.file_url))throw Error('upload');media.set(target,result.file_url);}
          t+='<img src="'+escape(media.get(target))+'" alt="">';
        }catch{skipped++;}
      }
      content+=t;
    }
    const heading=style.match(/heading\s*([1-3])/i);const tag=heading?'h'+heading[1]:'p';const css=['left','right','center','justify'].includes(align)?' style="text-align:'+align+'"':'';
    return '<'+tag+css+'>'+content+'</'+tag+'>';
  }
  let html='';
  for(const node of [...(body?.children||[])]){
    if(node.localName==='p')html+=await renderPara(node);
    else if(node.localName==='tbl'){
      // Keep cell text and row grouping; the editor can reconstruct a table if desired.
      for(const row of [...node.children].filter(n=>n.localName==='tr'))html+='<p>'+[...row.children].filter(n=>n.localName==='tc').map(c=>escape(descendants(c,'t').map(t=>t.textContent).join(' '))).join(' | ')+'</p>';
    }
  }
  return {html,skipped};
}
export async function compressArticleImage(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<500000)return file;
 try{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.83));return blob&&blob.size<file.size?new File([blob],file.name.replace(/\.[^.]+$/,'.webp'),{type:'image/webp'}):file;}catch{return file;}
}
