import React from 'react';
import { cn } from '@/lib/utils';
import Card from './Card';
import Badge from './Badge';
import Button from './Button';
import Price from './Price';

function Media({ image, alt, className }) {
  return image
    ? <div className={cn('ds-zoom-frame overflow-hidden', className)}><img src={image} alt={alt} loading="lazy" className="ds-zoom-img h-full w-full object-cover" /></div>
    : <div className={cn('bg-[var(--ds-surface-blue)]', className)} aria-hidden />;
}

// Product / service card (Figma 442:372). Empty fields render nothing.
export default function ItemCard({ variant = 'regular', image, title, description, tags = [], badge, price, was, ctaLabel = 'רוצה את זה', onCta, className }) {
  if (variant === 'compact') {
    return (
      <Card className={cn('group flex items-center gap-4 p-4', className)}>
        <Media image={image} alt={title} className="h-[110px] w-[110px] shrink-0 rounded-[var(--ds-r-md)]" />
        <div className="min-w-0 flex-1">
          {badge && <Badge className="mb-1">{badge}</Badge>}
          <h3 className="ds-h4">{title}</h3>
          {description && <p className="ds-sm mt-1 line-clamp-2 text-[var(--ds-ink-neutral)]">{description}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Price price={price} was={was} />
          {onCta && <Button size="sm" variant="soft" pill={false} onClick={onCta}>+ הוספה</Button>}
        </div>
      </Card>
    );
  }
  return (
    <Card className={cn('group flex flex-col overflow-hidden', className)}>
      <div className="relative">
        <Media image={image} alt={title} className="aspect-[8/5] w-full" />
        {badge && <Badge className="absolute right-3 top-3">{badge}</Badge>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="ds-h3">{title}</h3>
        {description && <p className="ds-body text-[var(--ds-ink-neutral)]">{description}</p>}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => <Badge key={t} tone="soft" className="font-medium">{t}</Badge>)}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ds-border-soft)] pt-4">
          <Price price={price} was={was} />
          {onCta && <Button variant="soft" pill={false} onClick={onCta} arrow>{ctaLabel}</Button>}
        </div>
      </div>
    </Card>
  );
}
