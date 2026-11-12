import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import AddRecommendation from '@/components/AddRecommendation';
import { PageContext } from './context';
import { useBusinessPage } from './useBusinessPage';
import {
  HeroSplit, HeroBanner, HeroDark, HeroGrid, TagTicker, Gallery,
  DealSection, AudienceSection, WhatWeDoSection, AdvantagesSection, UrgencyBanner,
  CatalogBanner, ReviewsSection, ProductsGrid, ProductsFeatured, StickyContact,
  ContactSplit, ContactCards, ContactCompact,
} from './sections';

// The four new business page templates (Figma 358:91, 472:335, 409:492, 472:825).
// "classic" keeps the existing BusinessDetails page and never reaches this component.
export const TEMPLATES = {
  service_a: (p) => [
    <HeroSplit key="hero" />,
    <TagTicker key="tags" variant="pills" />,
    <Gallery key="gallery" />,
    <DealSection key="deal" />,
    <AudienceSection key="aud" variant="soft" />,
    <WhatWeDoSection key="about" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactCards key="contact" />,
  ],
  service_b: (p) => [
    <HeroBanner key="hero" />,
    <TagTicker key="tags" variant="strip" />,
    <Gallery key="gallery" />,
    <DealSection key="deal" />,
    <AudienceSection key="aud" />,
    <WhatWeDoSection key="about" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactSplit key="contact" />,
  ],
  // Product templates: when the deal has an end date it is shown once, as the countdown banner
  products_a: (p) => [
    <HeroDark key="hero" />,
    <Gallery key="gallery" />,
    <ProductsGrid key="products" aside={<StickyContact />} />,
    <AdvantagesSection key="adv" variant="cards" />,
    <UrgencyBanner key="now" />,
    !p.deal?.ends_at && <DealSection key="deal" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactSplit key="contact" />,
  ],
  products_b: (p) => [
    <HeroGrid key="hero" />,
    <Gallery key="gallery" skip={4} />,
    <ProductsFeatured key="products" />,
    <AdvantagesSection key="adv" variant="numbers" />,
    <UrgencyBanner key="now" />,
    !p.deal?.ends_at && <DealSection key="deal" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactCompact key="contact" />,
  ],
};

export const isNewTemplate = (t) => Object.prototype.hasOwnProperty.call(TEMPLATES, t);

export default function BusinessTemplatePage({ business, template }) {
  const page = useBusinessPage(business);
  const [presetSubject, setPresetSubject] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, [business?.id]);

  const scrollTo = useCallback((id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const goToContact = useCallback((subject) => {
    if (subject) setPresetSubject(subject);
    scrollTo('contact');
  }, [scrollTo]);

  const writeReview = useCallback(() => {
    if (!user) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }
    const owner = business?.owner_email || business?.created_by;
    if (user.email === owner) return; // owners can't review themselves (same rule as the classic page)
    setReviewOpen(true);
  }, [user, business]);

  const ctx = useMemo(() => ({ ...page, presetSubject, scrollTo, goToContact, writeReview }), [page, presetSubject, scrollTo, goToContact, writeReview]);
  const sections = (TEMPLATES[template] || TEMPLATES.service_b)(ctx).filter(Boolean);

  return (
    <PageContext.Provider value={ctx}>
      <div dir="rtl" className="ds-root bg-white">
        {sections}
      </div>
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-lg">
          <AddRecommendation
            businessId={business.id}
            businessName={page.name}
            user={user}
            onClose={() => setReviewOpen(false)}
            onSuccess={() => setReviewOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </PageContext.Provider>
  );
}
