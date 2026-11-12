import React from 'react';
import { cn } from '@/lib/utils';

// price: number | null (null → "לפי הצעה"); was: optional previous price
export default function Price({ price, was, className }) {
  if (price == null) return <span className={cn('font-black text-[var(--ds-ink)]', className)}>לפי הצעה</span>;
  return (
    <span className={cn('inline-flex items-baseline gap-2', className)}>
      <span className="text-[24px] font-black text-[var(--ds-ink)]">₪{Number(price).toLocaleString('he-IL')}</span>
      {was != null && <span className="ds-xs whitespace-nowrap text-[var(--ds-ink-muted)] line-through">במקום ₪{Number(was).toLocaleString('he-IL')}</span>}
    </span>
  );
}
