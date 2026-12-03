import React from 'react';
import {Paperclip} from 'lucide-react';
import DocumentPreview from '../business/DocumentPreview';
import ArticleBody from './ArticleBody';
import ArticleImage from './ArticleImage';
import {safeUrl} from './richArticle';
export default function ArticleReadingContent({article}){
return <>{article.cover_image_uri&&<ArticleImage uri={article.cover_image_uri} alt={article.cover_alt||article.title||''} className="w-full rounded-2xl mt-6 object-cover max-h-[420px]"/>}<div className="mt-7"><ArticleBody content={article.content}/></div>{article.gallery_uris?.length>0&&<div className="grid grid-cols-2 gap-3 mt-7">{article.gallery_uris.map((uri,i)=><ArticleImage key={i} uri={uri} alt="" className="w-full h-36 object-cover rounded-xl"/>)}</div>}{article.attachments?.length>0&&<section className="mt-7 border-t pt-5"><h2 className="font-bold text-lg mb-3">קבצים נלווים</h2>{article.attachments.filter(f=>safeUrl(f.url,true)).map((f,i)=><DocumentPreview key={i} file={f} trigger={<button type="button" className="flex w-full gap-2 items-center rounded-lg border p-3 mb-2 text-start text-teal-700"><Paperclip size={16}/>{f.name || 'מסמך PDF'}</button>}/>)}</section>}{article.tags&&<div className="flex flex-wrap gap-2 mt-6">{article.tags.split(',').map(t=>t.trim()).filter(Boolean).map((t,i)=><span key={i} className="bg-slate-100 rounded-full px-3 py-1 text-xs">{t}</span>)}</div>}</>;
}
