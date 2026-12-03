import React from 'react';
import ArticleRichBody from './ArticleRichBody';
import { isRich } from './richArticle';

export default function ArticleBody({ content }) {
  if (isRich(content)) return <ArticleRichBody content={content} />;
  const blocks = String(content || '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5 text-slate-700 text-[17px] leading-8">
      {blocks.map((block, i) => {
        if (block.startsWith('## ')) {
          return (
            <h2 key={i} className="text-xl md:text-2xl font-black text-slate-900 pt-2">
              {block.slice(3)}
            </h2>
          );
        }
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (lines.length > 1 && lines.every((l) => l.startsWith('- ') || l.startsWith('• '))) {
          return (
            <ul key={i} className="list-disc pr-6 space-y-1.5">
              {lines.map((line, j) => (
                <li key={j}>{line.replace(/^[-•]\s*/, '')}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{block}</p>;
      })}
    </div>
  );
}