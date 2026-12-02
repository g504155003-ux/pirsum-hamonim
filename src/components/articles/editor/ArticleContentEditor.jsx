import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { ImagePlus, Images, Paperclip, Loader2, ClipboardPaste } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { RICH_PREFIX, toEditorHtml, articleText, safeUrl } from '../richArticle';

const formats = ['header','size','bold','italic','underline','strike','color','background','list','bullet','indent','align','direction','link','image','blockquote','width','height','alt'];
const imageTypes = ['image/jpeg','image/png','image/webp','image/gif'];
const cleanName = (name) => String(name || 'תמונה').replace(/\.[^.]+$/, '');
export default function ArticleContentEditor({ value, onChange, business }) {
  const ref = useRef(null), input = useRef(null), attachment = useRef(null), selection = useRef(null);
  const [busy,setBusy] = useState(false), [error,setError] = useState(''), [selected,setSelected] = useState(null), [galleryOpen,setGalleryOpen] = useState(false);
  const upload = async (files, isPdf = false, index = null) => {
    const q = ref.current?.getEditor(); if (!q || busy) return;
    let at = index ?? selection.current?.index ?? q.getSelection()?.index ?? Math.max(0,q.getLength()-1);
    setBusy(true); setError('');
    try {
      for (const file of Array.from(files).slice(0,10)) {
        if (file.size > 10*1024*1024 || !(isPdf ? file.type === 'application/pdf' : imageTypes.includes(file.type))) throw new Error('יש לבחור קובץ מתאים עד 10MB.');
        const {file_url} = await base44.integrations.Core.UploadPublicFile({file});
        if (!safeUrl(file_url,true)) throw new Error('לא התקבלה כתובת תקינה לקובץ.');
        if (isPdf) { const name = '📎 ' + file.name; q.insertText(at,name,{link:file_url},'user'); q.insertText(at+name.length,'\n','user'); at += name.length+1; }
        else { q.insertEmbed(at,'image',file_url,'user'); q.insertText(at+1,'\n','user'); at+=2; }
      }
      q.setSelection(at,0,'silent');
    } catch(e) {setError(e.message || 'העלאת הקובץ נכשלה. נסו שוב.');} finally {setBusy(false);}
  };
  const modules = useMemo(() => ({toolbar:{container:[[{header:[1,2,3,false]},{size:['small',false,'large','huge']}],['bold','italic','underline','strike'],[{color:[]},{background:[]}],[{align:[]},{direction:'rtl'}],[{list:'ordered'},{list:'bullet'},{indent:'-1'},{indent:'+1'}],['blockquote','link'],['clean']],handlers:{}},clipboard:{matchVisual:false},history:{delay:700,maxStack:100,userOnly:true}}),[]);
  useEffect(() => {
    const q = ref.current?.getEditor(); if (!q) return;
    const paste = (e) => {
      const files = Array.from(e.clipboardData?.files || []).filter(f => imageTypes.includes(f.type));
      if (files.length) {e.preventDefault(); e.stopImmediatePropagation(); upload(files,false,q.getSelection()?.index);}
    };
    const drop = (e) => {
      const files = Array.from(e.dataTransfer?.files || []).filter(f => imageTypes.includes(f.type));
      if (!files.length) return;
      e.preventDefault(); e.stopPropagation();
      const caret = document.caretRangeFromPoint?.(e.clientX,e.clientY);
      let at = q.getSelection()?.index;
      if (caret && q.root.contains(caret.startContainer)) {try {const blot=Quill.find(caret.startContainer,true); at=q.getIndex(blot)+caret.startOffset;} catch {}}
      upload(files,false,at);
    };
    const drag = e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    const click = e => setSelected(e.target.tagName === 'IMG' ? e.target : null);
    q.root.addEventListener('paste',paste,true);q.root.addEventListener('drop',drop);q.root.addEventListener('dragover',drag);q.root.addEventListener('click',click);
    return () => {q.root.removeEventListener('paste',paste,true);q.root.removeEventListener('drop',drop);q.root.removeEventListener('dragover',drag);q.root.removeEventListener('click',click);};
  },[busy]);
  const editImage = (kind,value) => {
    const q=ref.current?.getEditor(); if(!q || !selected?.isConnected) return;
    const blot=Quill.find(selected); if(!blot) return;
    const at=q.getIndex(blot);
    if(kind==='delete'){q.deleteText(at,1,'user');setSelected(null);}
    else if(kind==='align') q.formatLine(at,1,'align',value,'user');
    else if(kind==='caption'){q.insertText(at+1,'\n'+value+'\n','user');q.setSelection(at+value.length+3);}
    else q.formatText(at,1,kind,value,'user');
  };
  const gallery = [business?.logo_url, business?.image_url, ...(Array.isArray(business?.gallery_images)?business.gallery_images:[]), ...(Array.isArray(business?.images)?business.images:[])].map(x=>typeof x==='string'?x:x?.url||x?.image_url).filter(x=>safeUrl(x,true));
  const words=articleText(value).split(/\s+/).filter(Boolean).length;
  return <div className="space-y-3" dir="rtl">
    <div className="flex flex-wrap gap-2 items-center">
      <button type="button" disabled={busy} onClick={()=>input.current.click()} className="inline-flex items-center gap-2 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 px-3 py-2 text-sm font-bold"><ImagePlus size={17}/> הוספת תמונה</button>
      <button type="button" onClick={()=>setGalleryOpen(!galleryOpen)} className="inline-flex gap-2 items-center rounded-lg border px-3 py-2 text-sm"><Images size={17}/> גלריית העסק</button>
      <button type="button" disabled={busy} onClick={()=>attachment.current.click()} className="inline-flex gap-2 items-center rounded-lg border px-3 py-2 text-sm"><Paperclip size={17}/> צירוף PDF</button>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={e=>{upload(e.target.files);e.target.value='';}}/>
      <input ref={attachment} type="file" accept="application/pdf" className="hidden" onChange={e=>{upload(e.target.files,true);e.target.value='';}}/>
      {busy&&<span className="flex items-center gap-1 text-sm text-teal-700"><Loader2 size={16} className="animate-spin"/> מעלה קובץ...</span>}
    </div>
    {galleryOpen && <div className="border rounded-xl p-3">{gallery.length ? <div className="grid grid-cols-3 gap-2">{[...new Set(gallery)].map(url=><button key={url} type="button" onClick={()=>{const q=ref.current.getEditor(),at=selection.current?.index??q.getLength()-1;q.insertEmbed(at,'image',url,'user');q.insertText(at+1,'\n','user');setGalleryOpen(false);}}><img src={url} className="w-full h-24 object-cover rounded-lg" alt="הוספה למאמר"/></button>)}</div> : <p className="text-sm text-slate-500">לא נמצאו תמונות זמינות בגלריה.</p>}</div>}
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="flex items-center gap-2 text-xs text-slate-500"><ClipboardPaste size={16}/> אפשר להדביק תוכן מעוצב ממייל או Word, לגרור תמונות לתוכן או להדביק אותן באמצעות Ctrl+V.</div>
    <div className="rounded-xl overflow-hidden border border-slate-200 [&_.ql-toolbar]:!border-0 [&_.ql-toolbar]:!border-b [&_.ql-toolbar]:!bg-slate-50 [&_.ql-container]:!border-0 [&_.ql-editor]:!min-h-[380px] [&_.ql-editor]:!text-right [&_.ql-editor]:!leading-8 [&_.ql-editor]:!text-[16px] [&_.ql-editor]:[direction:rtl] [&_.ql-editor_img]:max-w-full">
      <ReactQuill ref={ref} theme="snow" value={toEditorHtml(value)} onChange={html=>onChange(RICH_PREFIX+html)} onChangeSelection={range=>{if(range)selection.current=range;}} modules={modules} formats={formats} placeholder="כאן מתחילים לכתוב את המאמר..."/>
    </div>
    {selected&&<div className="flex flex-wrap items-center gap-2 border rounded-lg bg-slate-50 p-2 text-sm"><b>עריכת תמונה:</b>{[240,420,720].map(w=><button type="button" key={w} className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('width',String(w))}>{w} פיקסל</button>)}<button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('align','center')}>מרכז</button><button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('align','right')}>ימין</button><button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('align','left')}>שמאל</button><button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>{const caption=window.prompt('כיתוב מתחת לתמונה');if(caption)editImage('caption',caption);}}>כיתוב</button><button type="button" className="text-red-600 px-2" onClick={()=>editImage('delete')}>הסרה</button></div>}
    <div className="flex justify-between flex-wrap gap-2 text-xs text-slate-500"><span>{words} מילים · כ־{Math.max(1,Math.ceil(words/200))} דקות קריאה</span><span>תמונות וקובצי PDF שמועלים כאן מיועדים לפרסום פומבי; אין לצרף מידע פרטי.</span></div>
  </div>;
}
