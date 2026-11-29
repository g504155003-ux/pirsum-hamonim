import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Pencil } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import BusinessForm from '@/components/BusinessForm';
import { useBusinessSeo } from '@/lib/useBusinessSeo';
import BusinessPrevNextNav from '@/components/business/BusinessPrevNextNav';
import AddRecommendation from '@/components/AddRecommendation';
import { PageContext } from './context';
import { useBusinessPage } from './useBusinessPage';
import {
  HeroSplit, HeroBanner, HeroGrid, TagTicker,
  VideoSection, DealSection, AudienceSection, WhatWeDoSection, AdvantagesSection, UrgencyBanner,
  CatalogBanner, ReviewsSection, ProductsGrid, ProductsFeatured, StickyColumn,
  ContactSplit, ContactCards, ContactCompact,
} from './sections';

// The four new business page templates (Figma 358:91, 472:335, 409:492, 472:825), plus "classic":
// the page every existing business gets until it picks a template, built like service A (her call, 29.11.2026).
const SERVICE_A = () => [
    <HeroSplit key="hero" />,
    <TagTicker key="tags" variant="pills" />,
    <VideoSection key="video" />,
    <DealSection key="deal" />,
    <AudienceSection key="aud" />,
    <WhatWeDoSection key="about" />,
    <CatalogBanner key="cat" />,
    <ReviewsSection key="rev" />,
    <ContactCards key="contact" />,
];

export const TEMPLATES = {
  service_a: SERVICE_A,
  classic: SERVICE_A,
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

// sections are styled by look: classic uses the service A design
const LOOK = { classic: 'service_a' };

export default function BusinessTemplatePage({ business, template, seoH1, canonicalUrl }) {
  const [editOpen, setEditOpen] = useState(false);
  const [presetSubject, setPresetSubject] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [user, setUser] = useState(null);
  // ?demo=1 / ?demo=offer: sample content for reviewing the design (nothing is saved)
  const demo = new URLSearchParams(window.location.search).get('demo') || null;
  const page = useBusinessPage(business, user, demo);
  useBusinessSeo(page.b, page.rawReviews, canonicalUrl);
  const look = LOOK[template] || template;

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

  const ctx = useMemo(() => ({ ...page, template: look, pageTemplate: template, seoH1, user, presetSubject, scrollTo, goToContact, writeReview }), [page, look, template, seoH1, user, presetSubject, scrollTo, goToContact, writeReview]);
  const sections = (TEMPLATES[template] || TEMPLATES.service_b)(ctx).filter(Boolean);

  return (
    <PageContext.Provider value={ctx}>
      <div dir="rtl" className="ds-root overflow-x-clip bg-white">
        {sections}
        {/* previous / next business in the same field and city, at the bottom of every template */}
        <BusinessPrevNextNav business={page.b} className="mx-auto w-full max-w-[1242px] px-4 pb-12 lg:px-6" />
      </div>
      {/* admins: edit the business from its page (kept from the classic page) */}
      {user?.role === 'admin' && (
        <>
          <button type="button" onClick={() => setEditOpen(true)} className="fixed bottom-20 left-4 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-[var(--ds-blue)] px-4 text-[14px] font-bold text-white shadow-[var(--ds-shadow-raised)] md:bottom-6">
            <Pencil className="h-4 w-4" />עריכת העסק
          </button>
          {editOpen && (
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto p-4" dir="rtl">
                <BusinessForm business={business} isAdmin onSave={() => setEditOpen(false)} onCancel={() => setEditOpen(false)} />
              </DialogContent>
            </Dialog>
          )}
        </>
      )}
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
