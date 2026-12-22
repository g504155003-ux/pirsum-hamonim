import React, { useState } from 'react';
import NewsletterSignupModal from '@/components/home/NewsletterSignupModal';
import { Button, Highlight, Smile } from '@/components/ds';
import { Shell } from '@/components/home-new/sections';

// "קטלוג המבצעים" sign-up box on the home page (the old newsletter banner, in the מ'חדש design).
// Sits right after "מבצעים חדשים"; the button opens the sign-up window.

export default function DealsCatalogBox() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Shell id="deals-catalog" className="!pt-0 !pb-10 lg:!pb-14">
        <div className="flex flex-col gap-4 rounded-[25px] border-[0.5px] border-[rgba(17,69,122,0.5)] bg-[var(--ds-surface-cream)] p-[18px] sm:flex-row sm:items-center sm:gap-6 sm:px-8 sm:py-6">
          <div className="flex items-center gap-3 sm:flex-1 sm:gap-5">
            <span aria-hidden className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[var(--ds-green)] sm:h-14 sm:w-14">
              <Smile color="#fff" className="h-7 w-7 sm:h-9 sm:w-9" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[19px] font-black leading-[1.35] text-[var(--ds-blue)] sm:text-[24px]">
                רוצים לקבל את המבצעים <Highlight>לפני כולם?</Highlight>
              </h2>
              <p className="mt-1.5 hidden text-[14.5px] leading-relaxed text-[var(--ds-blue)] sm:block">
                קטלוג המבצעים של פרסום המונים: כל המבצעים החדשים במקום אחד, למייל או לוואטסאפ.
              </p>
            </div>
          </div>
          <p className="text-[14px] leading-relaxed text-[var(--ds-blue)] sm:hidden">
            קטלוג המבצעים של פרסום המונים: כל המבצעים החדשים במקום אחד, למייל או לוואטסאפ.
          </p>
          <div className="flex flex-col items-stretch gap-1.5 sm:items-center">
            <Button type="button" variant="yellow" arrow onClick={() => setOpen(true)}>אני רוצה להצטרף</Button>
            <span className="text-center text-[12px] text-[rgba(17,69,122,0.7)]">מבצעים והטבות בלבד. אפשר לבטל בכל עת</span>
          </div>
        </div>
      </Shell>
      <NewsletterSignupModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
