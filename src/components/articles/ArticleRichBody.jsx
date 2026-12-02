import React from 'react';
import { toEditorHtml, safeUrl } from './richArticle';
import 'react-quill/dist/quill.snow.css';
const allowed = new Set(['p','div','br','h1','h2','h3','h4','strong','b','em','i','u','s','strike','blockquote','pre','code','ol','ul','li','span','a','img','sub','sup','hr']);
const skip = new Set(['script','style','iframe','object','embed','svg','math','template']);
function render(node, key) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return null;
  const tag = node.tagName.toLowerCase();
  if (skip.has(tag)) return null;
  const children = Array.from(node.childNodes).map((n,i) => render(n,i));
  if (!allowed.has(tag)) return <React.Fragment key={key}>{children}</React.Fragment>;
  const props = { key };
  const classes = Array.from(node.classList).filter(c => /^ql-(align-(center|right|left|justify)|direction-rtl|size-(small|large|huge)|indent-[1-8])$/.test(c));
  if (classes.length) props.className = classes.join(' ');
  const color = node.style.color, bg = node.style.backgroundColor;
  if (color || bg) props.style = { color: color || undefined, backgroundColor: bg || undefined };
  if (tag === 'a') {
    const href = safeUrl(node.getAttribute('href'));
    if (!href) return <React.Fragment key={key}>{children}</React.Fragment>;
    return <a {...props} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
  }
  if (tag === 'img') {
    const src = safeUrl(node.getAttribute('src'), true);
    if (!src) return null;
    const width = node.getAttribute('width');
    return <img key={key} src={src} alt={node.getAttribute('alt') || ''} loading="lazy" className="max-w-full h-auto rounded-lg" style={{width: /^\d{1,4}$/.test(width || '') ? Math.min(Number(width),1200) + 'px' : undefined}} />;
  }
  return React.createElement(tag, props, ['br','hr'].includes(tag) ? undefined : children);
}
export default function ArticleRichBody({content}) {
  const doc = new DOMParser().parseFromString(toEditorHtml(content), 'text/html');
  return <div dir="rtl" className="ql-editor !p-0 !whitespace-normal text-[17px] leading-8 [&_p]:mb-3 [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_a]:text-teal-700 [&_img]:my-3">{Array.from(doc.body.childNodes).map((n,i) => render(n,i))}</div>;
}
