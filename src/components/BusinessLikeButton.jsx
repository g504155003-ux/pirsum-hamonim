import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';
import { useBusinessLikes } from '@/hooks/useBusinessLikes';

// The yellow heart with the business's like count — a public "people like this business" signal,
// separate from saving to favorites (that's the bookmark).
// The count is always shown (0 too); the heart is filled only when the viewer liked it.
function YellowHeart({ className, filled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.8 4.5 6.7 4.5c2.2 0 3.6 1.2 5.3 3.1 1.7-1.9 3.1-3.1 5.3-3.1 3.9 0 5.8 4.1 4.3 7.4C19.5 16.4 12 21 12 21z"
        fill={filled ? '#fbc403' : '#fef3cd'} stroke="#e3a900" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export default function BusinessLikeButton({ businessId, size = 'sm', className }) {
  const { data: user } = useQuery({ queryKey: ['user-me'], queryFn: () => base44.auth.me(), staleTime: Infinity, retry: false });
  const { likes, liked, toggle } = useBusinessLikes(businessId, user);
  const lg = size === 'lg';
  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? 'ביטול לייק לעסק' : 'לייק לעסק'}
      title={liked ? `נתת לייק · ${likes} לייקים לעסק · לחיצה מבטלת` : `${likes} לייקים לעסק · לחיצה = אהבתי`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border font-black text-[#11457a] transition-colors',
        liked ? 'border-[#fbc403] bg-[#fef3cd]' : 'border-[#fbc403] bg-white hover:bg-[#fef3cd]',
        lg ? 'h-11 px-4 text-[17px]' : 'h-8 px-2.5 text-[14px]',
        className,
      )}
    >
      <YellowHeart filled={liked} className={cn('transition-transform active:scale-125', lg ? 'h-6 w-6' : 'h-[18px] w-[18px]')} />
      <span>{likes}</span>
    </button>
  );
}
