import React from 'react';
import {articleFonts} from './articleFonts';
import DocumentPreview from '../business/DocumentPreview';
import useArticleImageFlow from './useArticleImageFlow';
import { toEditorHtml, safeUrl } from './richArticle';
import 'react-quill/dist/quill.snow.css';
const allowed = new Set(['p','div','br','h1','h2','h3','h4','strong','b','em','i','u','s','strike','blockquote','pre','code','ol','ul','li','span','a','img','sub','sup','hr']);
const skip = new Set(['script','style','iframe','object','embed','svg','math','template']);
function render(node, key, openPdf) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return null;
  const tag = node.tagName.toLowerCase();
  if (skip.has(tag)) return null;
  if(tag==='div' && node.classList.contains('article-editor-table')) {try{const rows=JSON.parse(node.getAttribute('data-table'));if(!Array.isArray(rows))return null;return <div key={key} className="overflow-x-auto my-4"><table className="w-full border-collapse"><tbody>{rows.slice(0,20).map((row,i)=><tr key={i}>{Array.isArray(row)&&row.slice(0,8).map((cell,j)=><td key={j} className="border border-slate-300 px-3 py-2">{String(cell).slice(0,2000)}</td>)}</tr>)}</tbody></table></div>;}catch{return null;}}
  if (tag === 'span' && node.classList.contains('article-pdf')) {
    const url = safeUrl(node.dataset.pdfUrl, true);
    const image = node.querySelector('img');
    if (!url || !image) return null;
    const name = node.dataset.pdfName || 'מסמך PDF';
    return <button key={key} type="button" className="article-pdf" aria-label={'קריאת PDF · ' + name} onClick={()=>openPdf({url,name})}>
      {render(image, 0, openPdf)}<span className="article-pdf-label">קריאת PDF</span>
    </button>;
  }
  const children = Array.from(node.childNodes).map((n,i) => render(n,i,openPdf));
  if (!allowed.has(tag)) return <React.Fragment key={key}>{children}</React.Fragment>;
  const props = { key };
  const classes = Array.from(node.classList).filter(c => /^ql-(align-(center|right|left|justify)|direction-(rtl|ltr)|size-(small|large|huge)|indent-[1-8]|marker-(disc|circle|square|dash|decimal|hebrew|latin))$/.test(c) || (c.startsWith('ql-font-') && Object.hasOwn(articleFonts, c.slice(8))));
  if (classes.length) props.className = classes.join(' ');
  const color = node.style.color, bg = node.style.backgroundColor;
  if (color || bg) props.style = { color: color || undefined, backgroundColor: bg || undefined };
  const direction = classes.find(name => name.startsWith('ql-direction-'));
  if (direction) {
    props.dir = direction.slice('ql-direction-'.length);
    if (!classes.some(name => name.startsWith('ql-align-'))) {
      props.style = { ...props.style, textAlign: 'start' };
    }
  }
  if (tag === 'a') {
    const href = safeUrl(node.getAttribute('href'));
    if (!href) return <React.Fragment key={key}>{children}</React.Fragment>;
    return <a {...props} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
  }
  if (tag === 'img') {
    const src = safeUrl(node.getAttribute('src'), true);
    if (!src) return null;
    const width = node.getAttribute('width');
    const align = node.dataset.imageAlign;
    const imageAlign = ['left','center','right'].includes(align) ? align : undefined;
    return <img key={key} data-image-align={imageAlign} src={src} alt={node.getAttribute('alt') || ''} loading="lazy" className="inline-block max-w-full h-auto rounded-lg" style={{width: /^\d{1,4}$/.test(width || '') ? Math.min(Number(width),1200) + 'px' : undefined}} />;
  }
  return React.createElement(tag, props, ['br','hr'].includes(tag) ? undefined : children);
}
export default function ArticleRichBody({content}) {
  const body = React.useRef(null);
  const [readingPdf, setReadingPdf] = React.useState(null);
  const getImageBody = React.useCallback(() => body.current, []);
  const flow = useArticleImageFlow(getImageBody);
  const doc = new DOMParser().parseFromString(toEditorHtml(content), 'text/html');
  return <><style ref={flow.styles} /><div ref={body} id={flow.scope} data-article-flow="" dir="rtl" className="ql-editor !p-0 !whitespace-normal text-[17px] leading-8 [&_p]:mb-3 [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_a]:text-teal-700 [&_img]:my-3">{Array.from(doc.body.childNodes).map((n,i) => render(n,i,setReadingPdf))}</div>{readingPdf && <DocumentPreview file={readingPdf} open onOpenChange={open=>{if(!open)setReadingPdf(null);}}/>}</>;
}
