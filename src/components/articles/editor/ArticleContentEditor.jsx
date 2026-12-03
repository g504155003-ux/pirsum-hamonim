import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import './articleToolbar.css';
import {articleFonts} from '../articleFonts';
import { ArticlePdf, articleMediaBlot } from './articlePdfEmbed';
import { pdfCoverFile } from '@/lib/pdfToImage';
import DocumentPreview from '@/components/business/DocumentPreview';
import useArticleImageFlow from '../useArticleImageFlow';
import { ImagePlus, Images, Loader2, ClipboardPaste, Undo2, Redo2, Table2, Minus, FileUp } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import {importArticleFile,compressArticleImage} from './articleImport';
import { RICH_PREFIX, toEditorHtml, articleText, safeUrl } from '../richArticle';

// Unformatted article paragraphs inherit Hebrew direction. Store an explicit
// LTR value so switching direction survives HTML serialization and reopening.
const Parchment = Quill.import('parchment');
Quill.register(new Parchment.Attributor.Class('direction', 'ql-direction', {
  scope: Parchment.Scope.BLOCK,
  whitelist: ['rtl', 'ltr'],
}), true);

function nextArticleDirection(editor, range) {
  const direction = editor.getFormat(range.index, range.length).direction;
  return direction === 'ltr' ? 'rtl' : 'ltr';
}

function toggleArticleDirection() {
  const editor = this.quill;
  const range = editor.getSelection(true);
  if (!range) return;
  const direction = nextArticleDirection(editor, range);
  const lines = editor.getLines(range.index, Math.max(range.length, 1));
  const Delta = Quill.import('delta');
  const change = new Delta();
  let offset = 0;
  for (const line of lines) {
    const newline = editor.getIndex(line) + line.length() - 1;
    const attributes = { direction };
    if (direction === 'ltr' && line.formats().align === 'right') attributes.align = null;
    change.retain(newline - offset).retain(1, attributes);
    offset = newline + 1;
  }
  editor.updateContents(change, 'user');
}

const BlockEmbed = Quill.import('blots/block/embed');
class ArticleTable extends BlockEmbed {
  static blotName = 'articleTable'; static tagName = 'DIV'; static className = 'article-editor-table';
  static create(value) { const node=super.create(); node.setAttribute('data-table',JSON.stringify(value)); node.setAttribute('contenteditable','false'); const table=document.createElement('table'); for(const row of value){const tr=table.insertRow();for(const cell of row){const td=tr.insertCell();td.textContent=cell;}} node.appendChild(table); return node; }
  static value(node) {try{return JSON.parse(node.getAttribute('data-table'));}catch{return [['']];}}
}
class ArticleRule extends BlockEmbed {static blotName='articleRule';static tagName='HR';}
Quill.register(ArticleTable,true);Quill.register(ArticleRule,true);
const ImageEmbed = Quill.import('formats/image');
const imagePositions = ['left', 'center', 'right'];
class ArticleImageEmbed extends ImageEmbed {
  static formats(node) {
    const formats = super.formats(node);
    if (imagePositions.includes(node.dataset.imageAlign)) formats.imageAlign = node.dataset.imageAlign;
    return formats;
  }
  format(name, value) {
    if (name !== 'imageAlign') return super.format(name, value);
    if (imagePositions.includes(value)) this.domNode.dataset.imageAlign = value;
    else delete this.domNode.dataset.imageAlign;
  }
}
Quill.register(ArticleImageEmbed, true);

const Font = Quill.import('formats/font');
Font.whitelist = [...new Set([...Font.whitelist, ...Object.keys(articleFonts)])];
Quill.register(Font, true);

function changeArticleIndent(step) {
  this.quill.format('indent', step, 'user');
}

const articleIcons = {
  '✓': 'אישור', '✕': 'ביטול', '★': 'כוכב', '♥': 'לב',
  '💡': 'רעיון', '📌': 'נעץ', '⚠️': 'שימו לב', '❓': 'שאלה',
  '☎️': 'טלפון', '✉️': 'מעטפה', '📍': 'מיקום', '📅': 'תאריך',
  '⏰': 'שעה', '🔗': 'קישור', '📎': 'קובץ מצורף', '📖': 'ספר',
  '←': 'חץ שמאלה', '→': 'חץ ימינה', '🔔': 'תזכורת', '🎁': 'מתנה',
};

function insertArticleIcon(icon) {
  if (!Object.hasOwn(articleIcons, icon)) return;
  const editor = this.quill;
  const range = editor.getSelection(true);
  if (!range) return;
  const formats = Object.fromEntries(Object.entries(editor.getFormat(range.index, 0))
    .filter(([name]) => Parchment.query(name, Parchment.Scope.INLINE)));
  const Delta = Quill.import('delta');
  editor.history.cutoff();
  editor.updateContents(new Delta().retain(range.index).delete(range.length).insert(icon, formats), 'user');
  editor.setSelection(range.index + icon.length, 0, 'silent');
  editor.history.cutoff();
}

const bulletChoices = { disc: '• עיגול מלא', circle: '○ עיגול חלול', square: '▪ ריבוע', dash: '– מקף' };
const numberChoices = { decimal: '1, 2, 3 · מספרים', hebrew: 'א, ב, ג · אותיות בעברית', latin: 'a, b, c · אותיות באנגלית' };
Quill.register(new Parchment.Attributor.Class('articleMarker', 'ql-marker', {
  scope: Parchment.Scope.BLOCK,
  whitelist: [...Object.keys(bulletChoices), ...Object.keys(numberChoices)],
}), true);

function listChoiceHandler(type) {
  return function (choice) {
    const editor = this.quill;
    const range = editor.getSelection(true);
    if (!range) return;
    const remove = choice === 'remove';
    editor.formatLine(range.index, range.length, {
      list: remove ? false : type,
      articleMarker: remove ? false : choice,
    }, 'user');
  };
}

const formats = ['articleMarker','header','size','font','bold','italic','underline','strike','color','background','list','bullet','indent','align','direction','link','image','blockquote','width','height','alt','imageAlign','articlePdf','articleTable','articleRule'];
const imageTypes = ['image/jpeg','image/png','image/webp','image/gif'];

function labelArticleToolbar(toolbar) {
  const captions = {
    header: 'סגנון פסקה', font: 'גופן', size: 'גודל גופן', bold: 'מודגש', italic: 'נטוי',
    underline: 'קו תחתון', strike: 'קו חוצה', color: 'צבע טקסט', background: 'צבע רקע',
    align: 'יישור', direction: 'כתיבה מימין לשמאל', blockquote: 'ציטוט', link: 'קישור', clean: 'ניקוי עיצוב',
    articleIcon: 'אייקונים', numberChoice: 'רשימה ממוספרת', bulletChoice: 'רשימת תבליטים',
    indent: { '+1': 'הגדלת כניסה', '-1': 'הקטנת כניסה' },
  };
  const choices = {
    articleIcon: articleIcons,
    numberChoice: { ...numberChoices, remove: 'הסרת הרשימה' },
    bulletChoice: { ...bulletChoices, remove: 'הסרת הרשימה' },
    font: { '': 'ברירת מחדל', ...articleFonts },
    header: { '': 'טקסט רגיל', 1: 'כותרת 1', 2: 'כותרת 2', 3: 'כותרת 3' },
    size: { small: 'קטן', '': 'רגיל', large: 'גדול', huge: 'גדול מאוד' },
    align: { '': 'לשמאל', center: 'למרכז', right: 'לימין', justify: 'לשני הצדדים' },
  };
  for (const [format, caption] of Object.entries(captions)) {
    toolbar.querySelectorAll('button.ql-' + format + ', .ql-picker.ql-' + format).forEach(control => {
      const label = typeof caption === 'string' ? caption : caption[control.value];
      const trigger = control.querySelector('.ql-picker-label') || control;
      trigger.setAttribute('aria-label', label);
      trigger.title = label;
      control.querySelectorAll('.ql-picker-item').forEach(item => {
        const choice = choices[format]?.[item.dataset.value || ''];
        if (choice) {
          item.dataset.caption = format === 'articleIcon' ? item.dataset.value : choice;
          if (format === 'articleIcon') item.title = choice;
          item.setAttribute('aria-label', choice);
        }
      });
    });
  }
}

export default function ArticleContentEditor({ value, onChange, business, onBusyChange }) {
  const ref = useRef(null), input = useRef(null), importInput=useRef(null), selection = useRef(null);
  const [busy,setBusy] = useState(false), [error,setError] = useState(''), [selected,setSelected] = useState(null), [galleryOpen,setGalleryOpen] = useState(false);
  const editorHost = useRef(null);
  const imageTools = useRef(null);
  const getImageBody = React.useCallback(() => ref.current?.getEditor().root, []);
  const flow = useArticleImageFlow(getImageBody);
  const actionBar = useRef(null);
  React.useLayoutEffect(() => {
    const host = editorHost.current;
    const actions = actionBar.current;
    const header = host.closest('[role="dialog"]')?.querySelector('[data-article-dialog-header]');
    const measure = () => {
      host.style.setProperty('--article-header-height', (header?.offsetHeight || 0) + 'px');
      host.style.setProperty('--article-actions-height', actions.offsetHeight + 'px');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(actions);
    if (header) observer.observe(header);
    return () => observer.disconnect();
  }, []);
  React.useLayoutEffect(() => {
    const host = editorHost.current;
    const panel = imageTools.current;
    if (!selected || !panel || !host) return;
    const dialog = host.closest('[role="dialog"]');
    const position = () => {
      const image = selected.getBoundingClientRect();
      const bounds = host.getBoundingClientRect();
      const clip = dialog?.getBoundingClientRect();
      const toolbarBottom = host.querySelector('.ql-toolbar')?.getBoundingClientRect().bottom ?? 0;
      const top = Math.max(0, clip?.top ?? 0, toolbarBottom) + 8;
      const bottom = Math.min(window.innerHeight, clip?.bottom ?? window.innerHeight) - 8;
      panel.style.visibility = image.bottom < top || image.top > bottom ? 'hidden' : 'visible';
      panel.style.maxHeight = Math.max(0, bottom - top) + 'px';
      const height = panel.offsetHeight;
      const below = image.bottom + 8;
      const above = image.top - height - 8;
      const preferred = below + height <= bottom ? below : above;
      const y = Math.max(top, Math.min(preferred, bottom - height));
      const x = Math.max(0, Math.min(image.right - bounds.left - panel.offsetWidth, bounds.width - panel.offsetWidth));
      panel.style.top = (y - bounds.top) + 'px';
      panel.style.left = x + 'px';
    };
    position();
    const observer = new ResizeObserver(position);
    [selected, host, panel, dialog].filter(Boolean).forEach(node => observer.observe(node));
    document.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    return () => {
      observer.disconnect();
      document.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
    };
  }, [selected, value]);

  const [images, setImages] = useState([]);
  React.useLayoutEffect(() => {
    const root = ref.current?.getEditor().root;
    if (!root) return;
    const current = Array.from(root.querySelectorAll('img'));
    setImages(previous => previous.length === current.length && previous.every((img, i) => img === current[i]) ? previous : current);
    setSelected(previous => current.includes(previous) ? previous : null);
  }, [value]);

  useEffect(() => {
    if (!selected) return;
    // A visual effect on the live node keeps the selection out of saved HTML.
    const mark = selected.animate([{ outline: '3px solid #0f766e', outlineOffset: '2px' }], {
      duration: 0, fill: 'forwards',
    });
    return () => mark.cancel();
  }, [selected]);

  const [table,setTable]=useState(null);
  const upload = async (files, allowPdf = false, index = null, replaceTarget = null) => {
    const q = ref.current?.getEditor(); if (!q || busy) return;
    let at = index ?? selection.current?.index ?? q.getSelection()?.index ?? Math.max(0,q.getLength()-1);
    setBusy(true); onBusyChange?.(true); setError('');
    try {
      for (const file of Array.from(files).slice(0,10)) {
        const isPdf = allowPdf && (file.type === 'application/pdf' || (!file.type && /\.pdf$/i.test(file.name)));
        if (file.size > 10*1024*1024 || !(isPdf || imageTypes.includes(file.type))) throw new Error('יש לבחור תמונה או PDF עד 10MB.');
        let cover;
        if (isPdf) {
          try { cover = await pdfCoverFile(file); }
          catch { throw new Error('לא ניתן לקרוא את העמוד הראשון. יש לבחור PDF תקין ללא סיסמה.'); }
        }
        const sendFile = async inputFile => {
          const {file_url} = await base44.integrations.Core.UploadFile({file:inputFile});
          if (!safeUrl(file_url,true)) throw new Error('לא התקבלה כתובת תקינה לקובץ.');
          return file_url;
        };
        const url = await sendFile(isPdf ? file : await compressArticleImage(file));
        const embed = isPdf ? {articlePdf:{url, name:file.name, cover:await sendFile(cover)}} : {image:url};
        const Delta = Quill.import('delta');
        if (replaceTarget) {
          if (!q.root.contains(replaceTarget)) throw new Error('התמונה שנבחרה להחלפה הוסרה מהמאמר.');
          at = q.getIndex(articleMediaBlot(replaceTarget));
          const ordinal = Array.from(q.root.querySelectorAll('img')).indexOf(replaceTarget);
          q.updateContents(new Delta().retain(at).insert(embed, ArticleImageEmbed.formats(replaceTarget)).delete(1), 'user');
          const replacement = q.root.querySelectorAll('img')[ordinal];
          setSelected(current => current === replaceTarget || !current ? replacement : current);
          return;
        }
        q.updateContents(new Delta().retain(at).insert(embed, isPdf ? {width:'420',alt:file.name} : {}).insert('\n'), 'user');
        at += 2;
      }
      q.setSelection(at,0,'silent');
    } catch(e) {setError(e.message || 'העלאת הקובץ נכשלה. נסו שוב.');} finally {setBusy(false);onBusyChange?.(false);}
  };
  const importFile=async(file)=>{
    if(!file||busy)return;
    if(!window.confirm('לייבא את הקובץ לתוך המאמר במיקום הסמן? התמונות הכלולות יועלו לפרסום פומבי.'))return;
    setBusy(true);onBusyChange?.(true);setError('');
    try{const result=await importArticleFile(file);const q=ref.current.getEditor();const at=selection.current?.index??Math.max(0,q.getLength()-1);q.clipboard.dangerouslyPasteHTML(at,result.html,'user');if(result.skipped)setError('הייבוא הושלם, אך '+result.skipped+' תמונות לא הועברו.');}
    catch(e){setError(e.message||'הייבוא נכשל');}finally{setBusy(false);onBusyChange?.(false);}
  };
  const modules = useMemo(() => ({toolbar:{container:[[{articleIcon:Object.keys(articleIcons)},{header:[1,2,3,false]},{font:[false,...Object.keys(articleFonts)]},{size:['small',false,'large','huge']}],['bold','italic','underline','strike'],[{color:[]},{background:[]}],[{align:[]},{direction:'rtl'}],[{numberChoice:[...Object.keys(numberChoices),'remove']},{bulletChoice:[...Object.keys(bulletChoices),'remove']},{indent:'-1'},{indent:'+1'}],['blockquote','link'],['clean']],handlers:{articleIcon:insertArticleIcon,numberChoice:listChoiceHandler('ordered'),bulletChoice:listChoiceHandler('bullet'),direction:toggleArticleDirection,indent:changeArticleIndent}},clipboard:{matchVisual:false},history:{delay:700,maxStack:100,userOnly:true}}),[]);
  useEffect(() => {
    const q = ref.current?.getEditor(); if (!q) return;
    const toolbar = q.getModule('toolbar').container;
    labelArticleToolbar(toolbar);
    const directionButton = toolbar.querySelector('button.ql-direction');
    const syncDirectionLabel = () => {
      const range = q.getSelection() || selection.current || { index: 0, length: 0 };
      const label = nextArticleDirection(q, range) === 'ltr' ? 'כתיבה משמאל לימין' : 'כתיבה מימין לשמאל';
      directionButton.setAttribute('aria-label', label);
      directionButton.title = label;
    };
    syncDirectionLabel();
    q.on('editor-change', syncDirectionLabel);
    const paste = (e) => {
      const files = Array.from(e.clipboardData?.files || []).filter(f => imageTypes.includes(f.type));
      const html=e.clipboardData?.getData('text/html');
      if(html){const doc=new DOMParser().parseFromString(html,'text/html');const embedded=[...doc.querySelectorAll('img')].filter(im=>/^data:image\/(png|jpeg|webp|gif);base64,/i.test(im.getAttribute('src')||''));if(embedded.length){e.preventDefault();e.stopImmediatePropagation();const at=q.getSelection()?.index??q.getLength()-1;setBusy(true);onBusyChange?.(true);(async()=>{try{for(const im of embedded){try{const blob=await (await fetch(im.src)).blob();if(blob.size>10*1024*1024)throw Error('image too large');const result=await base44.integrations.Core.UploadFile({file:new File([blob],'pasted-image.'+blob.type.split('/')[1],{type:blob.type})});if(!safeUrl(result.file_url,true))throw Error('upload');im.src=result.file_url;}catch{im.remove();setError('חלק מהתמונות בהדבקה לא הועלו. אפשר להעלות אותן בנפרד.');}}q.clipboard.dangerouslyPasteHTML(at,doc.body.innerHTML,'user');}finally{setBusy(false);onBusyChange?.(false);}})();return;}}
      if (files.length && !html) {e.preventDefault(); e.stopImmediatePropagation(); upload(files,false,q.getSelection()?.index);}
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
    const click = e => {
      if (e.target.closest('.article-pdf-label')) {
        const file = ArticlePdf.value(e.target.closest('.article-pdf'));
        if (safeUrl(file.url, true)) setReadingPdf(file);
        return;
      }
      setSelected(e.target.tagName === 'IMG' ? e.target : null);const el=e.target.closest('.article-editor-table');if(el){const blot=Quill.find(el);if(blot)setTable({at:q.getIndex(blot),rows:ArticleTable.value(el)});}};
    q.root.addEventListener('paste',paste,true);q.root.addEventListener('drop',drop);q.root.addEventListener('dragover',drag);q.root.addEventListener('click',click);
    return () => {q.off('editor-change',syncDirectionLabel);q.root.removeEventListener('paste',paste,true);q.root.removeEventListener('drop',drop);q.root.removeEventListener('dragover',drag);q.root.removeEventListener('click',click);};
  },[busy]);
  const editImage = (kind,value) => {
    const q=ref.current?.getEditor(); if(!q || !selected || !q.root.contains(selected)) return;
    const blot=articleMediaBlot(selected); if(!blot) return;
    const at=q.getIndex(blot);
    if(kind==='delete'){q.deleteText(at,1,'user');setSelected(null);}
    else if(kind==='align') q.formatText(at,1,'imageAlign',value,'user');
    else if(kind==='caption'){q.insertText(at+1,'\n'+value+'\n','user');q.setSelection(at+value.length+3);}
    else q.formatText(at,1,kind,value,'user');
  };
  const gallery = (business?.image_urls || []).filter(x=>safeUrl(x,true) && !(business?.hidden_image_urls || []).includes(x));
  const insertBlock=(name,value)=>{const q=ref.current.getEditor();const at=selection.current?.index??q.getLength()-1;q.insertEmbed(at,name,value,'user');q.setSelection(Math.min(at+1,q.getLength()-1),0);};
  const replaceImage=useRef(null);
  const [readingPdf, setReadingPdf] = useState(null);
  const words=articleText(value).split(/\s+/).filter(Boolean).length;
  return <div ref={editorHost} className="relative space-y-3" dir="rtl">
    <div ref={actionBar} className="article-action-bar">
    <div className="article-actions flex flex-wrap gap-2 items-center">
      <button type="button" disabled={busy} onClick={()=>input.current.click()} className="inline-flex items-center gap-2 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 px-3 py-2 text-sm font-bold"><ImagePlus size={17}/> הוספת תמונה/PDF</button>
      <button type="button" onClick={()=>setGalleryOpen(!galleryOpen)} className="inline-flex gap-2 items-center rounded-lg border px-3 py-2 text-sm"><Images size={17}/> גלריית העסק</button>
      <button type="button" disabled={busy} title="ייבוא Word או HTML" onClick={()=>importInput.current.click()} className="inline-flex gap-2 items-center rounded-lg border px-3 py-2 text-sm"><FileUp size={17}/> ייבוא Word / HTML</button><input ref={importInput} type="file" accept=".docx,.html,.htm" className="hidden" onChange={e=>{importFile(e.target.files?.[0]);e.target.value='';}}/>
      <button type="button" title="הוספת טבלה" onClick={()=>setTable({at:null,rows:[['כותרת 1','כותרת 2'],['','']]})} className="inline-flex gap-2 items-center rounded-lg border px-3 py-2 text-sm"><Table2 size={17}/> טבלה</button>
      <button type="button" title="קו מפריד" onClick={()=>insertBlock('articleRule',true)} className="inline-flex gap-2 items-center rounded-lg border px-3 py-2 text-sm"><Minus size={17}/> קו מפריד</button>
      <button type="button" title="ביטול פעולה" aria-label="ביטול פעולה" onClick={()=>ref.current.getEditor().history.undo()} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-sm"><Undo2 size={17}/> ביטול פעולה</button>
      <button type="button" title="ביצוע חוזר" aria-label="ביצוע חוזר" onClick={()=>ref.current.getEditor().history.redo()} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-sm"><Redo2 size={17}/> ביצוע חוזר</button>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,.pdf" className="hidden" onChange={e=>{upload(e.target.files,true);e.target.value='';}}/>
      <input ref={replaceImage} type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,.pdf" className="hidden" onChange={e=>{if(selected)upload(e.target.files,true,null,selected);e.target.value='';}}/>
      {busy&&<span className="flex items-center gap-1 text-sm text-teal-700"><Loader2 size={16} className="animate-spin"/> מעלה קובץ...</span>}
    </div>
    {(galleryOpen || table) && <div className="article-action-panel">
    {galleryOpen && <div className="border rounded-xl p-3">{gallery.length ? <div className="grid grid-cols-3 gap-2">{[...new Set(gallery)].map(url=><button key={url} type="button" onClick={()=>{const q=ref.current.getEditor(),at=selection.current?.index??q.getLength()-1;q.insertEmbed(at,'image',url,'user');q.insertText(at+1,'\n','user');setGalleryOpen(false);}}><img src={url} className="w-full h-24 object-cover rounded-lg" alt="הוספה למאמר"/></button>)}</div> : <p className="text-sm text-slate-500">לא נמצאו תמונות זמינות בגלריה.</p>}</div>}
    {table && <div className="border rounded-xl p-3 space-y-2 bg-slate-50"><b>עריכת טבלה</b><div className="overflow-x-auto"><table className="w-full border-collapse"> <tbody>{table.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j} className="border p-1"><input aria-label={'תא '+(i+1)+','+(j+1)} className="w-full min-w-[65px] border rounded p-1 bg-white" value={cell} onChange={e=>setTable(t=>({...t,rows:t.rows.map((r,a)=>r.map((c,b)=>a===i&&b===j?e.target.value:c))}))}/></td>)}</tr>)}</tbody></table></div><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setTable(t=>({...t,rows:[...t.rows,Array(t.rows[0].length).fill('')]}))} disabled={table.rows.length>=20} className="border rounded p-2">+ שורה</button><button type="button" onClick={()=>setTable(t=>({...t,rows:t.rows.map(r=>[...r,''])}))} disabled={table.rows[0].length>=8} className="border rounded p-2">+ עמודה</button><button type="button" onClick={()=>setTable(t=>({...t,rows:t.rows.slice(0,-1)}))} disabled={table.rows.length<=1} className="border rounded p-2">− שורה</button><button type="button" onClick={()=>setTable(t=>({...t,rows:t.rows.map(r=>r.slice(0,-1))}))} disabled={table.rows[0].length<=1} className="border rounded p-2">− עמודה</button><button type="button" onClick={()=>{if(table.at!==null){const q=ref.current.getEditor();q.deleteText(table.at,1,'user');q.insertEmbed(table.at,'articleTable',table.rows,'user');}else insertBlock('articleTable',table.rows);setTable(null);}} className="bg-teal-700 text-white rounded p-2">שמירת טבלה</button><button type="button" onClick={()=>{if(table.at!==null)ref.current.getEditor().deleteText(table.at,1,'user');setTable(null);}} className="border rounded p-2">{table.at!==null?'מחיקת טבלה':'ביטול'}</button></div></div>}
    </div>}
    </div>
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="flex items-center gap-2 text-xs text-slate-500"><ClipboardPaste size={16}/> אפשר להדביק תוכן מעוצב ממייל או Word, לגרור תמונות לתוכן או להדביק אותן באמצעות Ctrl+V.</div>
    {readingPdf && <DocumentPreview file={readingPdf} open onOpenChange={open=>{if (!open) setReadingPdf(null);}}/>}
    <style ref={flow.styles} />
    <div id={flow.scope} data-article-flow="" className="article-quill rounded-xl border border-slate-200 [&_.ql-toolbar]:!border-0 [&_.ql-toolbar]:!border-b [&_.ql-toolbar]:!bg-slate-50 [&_.ql-container]:!border-0 [&_.ql-editor]:!min-h-[380px] [&_.ql-editor]:[text-align:start] [&_.ql-direction-ltr]:[direction:ltr] [&_.ql-editor]:!leading-8 [&_.ql-editor]:text-[16px] [&_.ql-editor]:[direction:rtl] [&_.ql-editor_img]:max-w-full [&_.article-editor-table_td]:border [&_.article-editor-table_td]:p-2 [&_.article-editor-table]:cursor-pointer [&_.article-editor-table_table]:w-full [&_.ql-editor_hr]:my-4">
      <ReactQuill ref={ref} theme="snow" value={toEditorHtml(value)} onChange={html=>onChange(RICH_PREFIX+html)} onChangeSelection={range=>{if(range)selection.current=range;}} modules={modules} formats={formats} placeholder="כאן מתחילים לכתוב את המאמר..."/>
    </div>
    {images.length > 0 && <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
      בחירת תמונה לעריכה
      <select className="rounded-lg border px-2 py-1" value={images.indexOf(selected)} onChange={e=>{
        const image = images[Number(e.target.value)] || null;
        setSelected(image);
        image?.scrollIntoView({block:'center', inline:'nearest'});
      }}>
        <option value={-1}>בחרו תמונה או לחצו עליה במאמר</option>
        {images.map((img,i)=><option key={i} value={i}>תמונה {i+1}{img.alt ? ' · '+img.alt : ''}</option>)}
      </select>
    </label>}
    {selected&&<div ref={imageTools} role="group" aria-label="עריכת התמונה הנבחרת" className="absolute z-30 flex w-full max-w-lg flex-wrap items-center gap-2 overflow-y-auto rounded-xl border border-teal-300 bg-white p-3 text-sm shadow-lg" style={{margin:0}}>
      <div className="flex w-full items-center justify-between">
        <b>עריכת תמונה {images.indexOf(selected)+1} מתוך {images.length}</b>
        <button type="button" className="rounded px-2 py-1 text-slate-600" onClick={()=>setSelected(null)}>סגירה</button>
      </div><label className="flex gap-1 items-center">רוחב <input type="range" min="100" max="1000" step="20" aria-label="רוחב תמונה" value={Number(selected.getAttribute('width'))||Math.round(selected.getBoundingClientRect().width)||420} onChange={e=>editImage('width',e.currentTarget.value)}/></label>{[240,420,720].map(w=><button type="button" key={w} className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('width',String(w))}>{w} פיקסל</button>)}<button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('align','center')}>מרכז</button><button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('align','right')}>ימין</button><button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>editImage('align','left')}>שמאל</button><button type="button" className="border rounded px-2 py-1 bg-white" onClick={()=>{const caption=window.prompt('כיתוב מתחת לתמונה');if(caption)editImage('caption',caption);}}>כיתוב</button><input aria-label="תיאור תמונה לנגישות" placeholder="תיאור תמונה לנגישות" className="border rounded px-2 py-1" value={selected.alt} onChange={e=>editImage('alt',e.target.value)}/><button type="button" className="border rounded px-2 py-1 bg-white" disabled={busy} onClick={()=>replaceImage.current.click()}>החלפה</button><button type="button" className="text-red-600 px-2" onClick={()=>editImage('delete')}>הסרה</button></div>}
    <div className="flex justify-between flex-wrap gap-2 text-xs text-slate-500"><span>{words} מילים · כ־{Math.max(1,Math.ceil(words/200))} דקות קריאה</span><span>תמונות וקובצי PDF שמועלים כאן מיועדים לפרסום פומבי; אין לצרף מידע פרטי.</span></div>
  </div>;
}
