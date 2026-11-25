import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import AddRecommendation from '@/components/AddRecommendation';
import { PageContext } from './context';
import { useBusinessPage } from './useBusinessPage';
import {
  HeroSplit, HeroBanner, HeroGrid, TagTicker,
  VideoSection, DealSection, AudienceSection, WhatWeDoSection, AdvantagesSection, UrgencyBanner,
  CatalogBanner, ReviewsSection, ProductsGrid, ProductsFeatured, StickyColumn,
  ContactSplit, ContactCards, ContactCompact,
} from './sections';

// The four new business page templates (Figma 358:91, 472:335, 409:492, 472:825).
// "classic" keeps the existing BusinessDetails page and never reaches this component.
export const TEMPLATES = {
  service_a: () => [
    <HeroSplit key="hero" />,
    <TagTicker key="tags" variant="pills" />,
    <VideoSection key="video" />,
    <DealSection key="deal" />,
    <AudienceSection key="aud" />,
    <WhatWeDoSection key="about" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactCards key="contact" />,
  ],
  service_b: () => [
    <HeroBanner key="hero" />,
    <TagTicker key="tags" variant="strip" />,
    <VideoSection key="video" />,
    <DealSection key="deal" />,
    <AudienceSection key="aud" />,
    <WhatWeDoSection key="about" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactSplit key="contact" />,
  ],
  // Product templates (no catalog section in their frames): the countdown banner shows a deal with an end date,
  // "מה חדש אצלנו" another item (see useBusinessPage). Products A: one sticky contact column below the hero.
  // Sales order (her review 22.11): the deal right after the hero → what's new → our products → advantages
  products_a: (p) => [
    <HeroBanner key="hero" />,
    <StickyColumn key="rest">
      <UrgencyBanner />
      <VideoSection />
      <DealSection />
      <ProductsGrid />
      <AdvantagesSection variant="cards" />
      <ReviewsSection />
      <ContactSplit />
    </StickyColumn>,
  ],
  products_b: (p) => [
    <HeroGrid key="hero" />,
    <UrgencyBanner key="now" />,
    <VideoSection key="video" />,
    <DealSection key="deal" />,
    <ProductsFeatured key="products" />,
    <AdvantagesSection key="adv" variant="numbers" />,
    <ReviewsSection key="rev" />,
    <ContactCompact key="contact" />,
  ],
};

export const isNewTemplate = (t) => Object.prototype.hasOwnProperty.call(TEMPLATES, t);

export default function BusinessTemplatePage({ business, template }) {
  const [presetSubject, setPresetSubject] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [user, setUser] = useState(null);
  const page = useBusinessPage(business, user);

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

  const ctx = useMemo(() => ({ ...page, template, user, presetSubject, scrollTo, goToContact, writeReview }), [page, template, user, presetSubject, scrollTo, goToContact, writeReview]);
  const sections = (TEMPLATES[template] || TEMPLATES.service_b)(ctx).filter(Boolean);

  return (
    <PageContext.Provider value={ctx}>
      <div dir="rtl" className="ds-root overflow-x-clip bg-white">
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
