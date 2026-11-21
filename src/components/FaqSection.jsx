import React, { useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionHead } from '@/components/ds';

// "שאלות ותשובות" block in the מ'חדש look: native <details> accordion (keyboard + screen readers for free)
// and FAQPage structured data for Google. items: [{ q, a }]
export default function FaqSection({ items, title = 'שאלות', highlight = 'ותשובות', id = 'faq', className }) {
  useEffect(() => {
    if (!items?.length) return undefined;
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.dataset.faq = id;
    el.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, [items, id]);

  if (!items?.length) return null;
  return (
    <section id={id} dir="rtl" className={cn('ds-root py-12 lg:py-16', className)}>
      <div className="mx-auto w-full max-w-[860px] px-4">
        <SectionHead title={title} highlight={highlight} className="mb-8" />
        <div className="flex flex-col gap-3">
          {items.map((x) => (
            <details key={x.q} className="group rounded-[18px] border border-[rgba(17,69,122,0.14)] bg-white shadow-[0_4px_14px_rgba(17,69,122,0.06)] open:bg-[#fffbeb]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-start text-[17px] font-bold text-[var(--ds-blue)] [&::-webkit-details-marker]:hidden">
                {x.q}
                <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-relaxed text-[var(--ds-ink-subtle)]">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
