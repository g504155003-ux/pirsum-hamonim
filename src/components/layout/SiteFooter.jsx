import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Logo } from "@/components/ds";
import NewsletterSignupModal from "@/components/home/NewsletterSignupModal";

// Footer in the מ'חדש language (Figma 472:784). Columns list only pages that exist today;
// links for sections still to be built (מבצעים, חדשות צרכנות, גמ״חים, חבילות פרסום) are added as they go live.

function Column({ title, children }) {
  return (
    <div>
      <h2 className="text-[17px] font-black text-[var(--ds-blue)]">{title}</h2>
      <ul className="mt-3 flex flex-col gap-[10px] whitespace-nowrap text-[15px] text-[var(--ds-ink-subtle)]">{children}</ul>
    </div>
  );
}

function Item({ to, onClick, children }) {
  const cls = "hover:text-[var(--ds-blue)] transition-colors";
  return (
    <li>
      {onClick ? <button type="button" onClick={onClick} className={cls}>{children}</button> : <Link to={to} className={cls}>{children}</Link>}
    </li>
  );
}

export default function SiteFooter({ user, onOpenAssistant }) {
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const dashboard = createPageUrl("Dashboard");
  const toDashboard = user ? undefined : () => base44.auth.redirectToLogin(dashboard);

  return (
    <footer className="ds-root mt-auto border-t border-[rgba(251,196,3,0.35)] bg-[#fffbeb] pb-24 md:pb-0">
      <div className="ds-container py-12 lg:py-16">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:flex lg:justify-between lg:gap-8">
          <div className="col-span-2 sm:col-span-4 lg:max-w-[331px]">
            <Logo className="text-[40px]" />
            <p className="mt-4 max-w-[280px] text-[15px] leading-[1.4] text-[var(--ds-ink-subtle)]">
              הפלטפורמה המובילה לעסקים בקהילה.
            </p>
            <form
              className="mt-5 flex gap-2"
              onSubmit={(e) => { e.preventDefault(); setNewsletterOpen(true); }}
            >
              <label className="sr-only" htmlFor="footer-newsletter">אימייל</label>
              <input
                id="footer-newsletter"
                type="email"
                placeholder="אימייל"
                className="h-11 min-w-0 flex-1 rounded-[6px] border border-dashed border-[rgba(17,69,122,0.25)] bg-white px-3 text-[13px] text-[var(--ds-ink)] placeholder:text-[var(--ds-ink-subtle)] focus:border-[var(--ds-blue)] focus:outline-none"
              />
              <button type="submit" className="h-11 shrink-0 rounded-[var(--ds-r-sm)] ds-btn-clouds bg-[var(--ds-blue)] px-4 text-[14px] text-white">
                הרשמה לעדכון
              </button>
            </form>
          </div>

          <Column title="לגולש">
            <Item to={createPageUrl("Directory")}>חיפוש עסקים</Item>
            <Item to="/newest">מה חדש</Item>
            <Item to="/Alephon">האלפון</Item>
            <Item onClick={onOpenAssistant}>שאל את הבוט</Item>
          </Column>

          <Column title="לבעל העסק">
            <Item to={dashboard + '?action=new'} onClick={user ? undefined : () => base44.auth.redirectToLogin(dashboard + '?action=new')}>הוספת עסק</Item>
            <Item to="/EmailDesignerHome">מעצב המיילים</Item>
            <Item to={createPageUrl("JoinUs")}>הצטרפות לקהילה</Item>
            <Item to={dashboard} onClick={toDashboard}>אזור אישי</Item>
          </Column>

          <Column title="הקהילה">
            <Item to="/AllReviews">המלצות</Item>
            <Item to={createPageUrl("FAQ")}>שאלות ותשובות</Item>
            <Item to={createPageUrl("Contact")}>צור קשר</Item>
          </Column>

          <Column title="מידע">
            <Item to={createPageUrl("About")}>אודות</Item>
            <Item to={createPageUrl("TermsOfService")}>תנאי שימוש</Item>
            <Item to={createPageUrl("PrivacyPolicy")}>פרטיות</Item>
            <Item to={createPageUrl("AccessibilityStatement")}>נגישות</Item>
            <Item to="/SiteIndex">מפת אתר</Item>
          </Column>
        </div>

        <div className="mt-10 border-t border-[rgba(251,196,3,0.35)] pt-6 text-[13px] text-[var(--ds-ink-subtle)]">
          © {new Date().getFullYear()} פרסום המונים. כל הזכויות שמורות. נבנה עבור הקהילה.
        </div>
      </div>

      <NewsletterSignupModal open={newsletterOpen} onClose={() => setNewsletterOpen(false)} />
    </footer>
  );
}
