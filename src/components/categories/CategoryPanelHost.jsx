import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import CategoryExplorer from './CategoryExplorer';
import { OPEN_CATEGORY_PANEL } from './useCategoryTree';

// One place that owns the "all categories" panel: a dialog on desktop, a bottom sheet on mobile.
// Anything can open it with openCategoryPanel() (home strip, mobile bottom bar…).
export default function CategoryPanelHost() {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const location = useLocation();

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(OPEN_CATEGORY_PANEL, on);
    return () => window.removeEventListener(OPEN_CATEGORY_PANEL, on);
  }, []);
  useEffect(() => { setOpen(false); }, [location.pathname]);

  const close = () => setOpen(false);

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="ds-root z-[100] flex h-[85vh] flex-col rounded-t-[24px] border-0 bg-white p-4 pb-6" dir="rtl">
          <SheetTitle className="pe-10 text-start text-[22px] font-black text-[var(--ds-blue)]">כל התחומים</SheetTitle>
          <SheetDescription className="sr-only">בחירת תחום או תת-תחום</SheetDescription>
          <CategoryExplorer layout="compact" onNavigate={close} className="mt-3 min-h-0 flex-1" />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="ds-root flex max-h-[88vh] max-w-[1000px] flex-col gap-0 rounded-[24px] border-0 bg-white p-6 sm:rounded-[24px]" dir="rtl">
        <DialogTitle className="mb-3 text-start text-[26px] font-black text-[var(--ds-blue)]">כל התחומים</DialogTitle>
        <DialogDescription className="sr-only">בחירת תחום או תת-תחום</DialogDescription>
        <CategoryExplorer layout="wide" hoverSelect onNavigate={close} className="min-h-0 flex-1" />
      </DialogContent>
    </Dialog>
  );
}
