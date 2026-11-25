import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Menu, Search, Bot, Shield, X } from "lucide-react";
import MegaMenu from "@/components/layout/MegaMenu";
import ToolsMenu from "@/components/layout/ToolsMenu";
import HeaderSearch from "@/components/layout/HeaderSearch";
import AccessibilityMenu from "@/components/AccessibilityMenu";
import { Logo } from "@/components/ds";
import { cn } from "@/lib/utils";

// Header in the מ'חדש language (Figma 472:336): blue top strip + white main row.
// Nav items for sections that are not built yet (מוצרים ושירותים, מבצעים, חדשות צרכנות) are added as their pages go live.

const NAV_LINK = "ds-root text-[16px] text-black hover:text-[var(--ds-blue)] transition-colors whitespace-nowrap";
const STRIP_LINK = "hover:underline underline-offset-4 whitespace-nowrap";
const CIRCLE = "flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ds-border)] bg-[var(--ds-surface-gray)] text-[var(--ds-ink-neutral)] hover:text-[var(--ds-blue)] hover:border-[var(--ds-blue)] transition-colors";

function Sep() {
  return <span aria-hidden className="opacity-60">|</span>;
}

function SearchPopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative" id="tour-search-desktop">
      <button type="button" className={CIRCLE} onClick={() => setOpen((v) => !v)} aria-label="חיפוש" aria-expanded={open}>
        {open ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
      </button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+12px)] z-50 w-[min(560px,90vw)] rounded-[var(--ds-r-lg)] bg-white p-3 shadow-[var(--ds-shadow-float)]">
          <HeaderSearch expanded />
        </div>
      )}
    </div>
  );
}

export default function SiteHeader({ user, isCheckingAuth, onOpenMenu, onOpenAssistant }) {
  const login = () => base44.auth.redirectToLogin(window.location.href);
  // same destination as the dashboard's "add business" button: the new-business flow (24.11.2026)
  const addBusinessHref = createPageUrl("Dashboard") + "?action=new";
  const onAddBusiness = (e) => {
    if (!user) {
      e.preventDefault();
      base44.auth.redirectToLogin(addBusinessHref);
    }
  };

  return (
    <header className="ds-root sticky top-0 z-50 bg-white shadow-[0_1px_0_var(--ds-border-soft)]">
      {/* Top strip */}
      <div className="bg-[var(--ds-blue)] text-white">
        <div className="mx-auto flex h-10 max-w-[1920px] items-center justify-between gap-4 px-4 text-[14px] lg:px-[42px]">
          <p className="truncate">מתחילים בחינם<span className="hidden sm:inline"> · מצטרפים ומפרסמים ללא עלות וללא התחייבות</span></p>
          <div className="flex shrink-0 items-center gap-3">
            <nav aria-label="מידע" className="hidden items-center gap-3 md:flex">
              <Link to={createPageUrl("About")} className={STRIP_LINK}>אודות</Link>
              <Sep />
              <Link to={createPageUrl("FAQ")} className={STRIP_LINK}>שאלות ותשובות</Link>
              <Sep />
              <Link to={createPageUrl("Contact")} className={STRIP_LINK}>צור קשר</Link>
              <span aria-hidden className="mx-1 h-4 w-px bg-white/35" />
            </nav>
            {!isCheckingAuth && (user ? (
              <>
                <Link to={createPageUrl("Dashboard")} className={STRIP_LINK}>האזור האישי</Link>
                <Sep />
                <Link to={createPageUrl("Favorites")} className={cn(STRIP_LINK, "hidden sm:inline")}>מועדפים</Link>
                <span className="hidden sm:inline"><Sep /></span>
                {user.role === "admin" && (
                  <>
                    <Link to={createPageUrl("Admin")} className={cn(STRIP_LINK, "hidden sm:inline-flex items-center gap-1")}><Shield className="h-3.5 w-3.5" />ניהול</Link>
                    <span className="hidden sm:inline"><Sep /></span>
                  </>
                )}
                <button type="button" onClick={() => base44.auth.logout()} className={STRIP_LINK}>התנתקות</button>
              </>
            ) : (
              <>
                <button type="button" onClick={login} className={STRIP_LINK}>כניסה</button>
                <Sep />
                <button type="button" onClick={login} className={STRIP_LINK}>הרשמה</button>
              </>
            ))}
            <AccessibilityMenu className="h-7 w-7 bg-transparent text-white hover:bg-white/15 hover:text-white [&_svg]:h-4 [&_svg]:w-4" />
          </div>
        </div>
      </div>

      {/* Main row */}
      <div className="mx-auto flex h-[72px] max-w-[1920px] items-center gap-3 px-4 min-[375px]:gap-6 lg:h-[91px] lg:px-[42px]">
        <button type="button" onClick={onOpenMenu} className="-ms-2 rounded-lg p-2 text-[var(--ds-blue)] lg:hidden" aria-label="תפריט">
          <Menu className="h-6 w-6" />
        </button>

        <Link to={createPageUrl("Home")} className="shrink-0" aria-label="מ׳חדש — לעמוד הבית">
          <Logo className="text-[29px] min-[375px]:text-[34px] lg:text-[44px]" />
        </Link>

        <nav id="tour-nav-desktop" className="me-auto ms-[min(6vw,110px)] hidden items-center gap-[clamp(20px,2.5vw,47px)] lg:flex" aria-label="ניווט ראשי">
          <Link to="/newest" className={NAV_LINK}>מה חדש</Link>
          <MegaMenu label="עסקים ובעלי מקצוע" showIcon={false} triggerClassName={cn(NAV_LINK, "inline-flex items-center gap-1 h-10")} />
          <ToolsMenu label="כלים לעסק" showIcon={false} triggerClassName={cn(NAV_LINK, "inline-flex items-center gap-1 h-10")} />
        </nav>

        <div className="ms-auto flex items-center gap-3 lg:ms-0">
          <Link
            id={user ? "tour-add-business" : "tour-add-business-guest"}
            to={addBusinessHref}
            onClick={onAddBusiness}
            className="inline-flex h-9 items-center whitespace-nowrap rounded-full ds-btn-clouds bg-[var(--ds-blue)] px-3 text-[13px] min-[375px]:px-4 text-white shadow-[var(--ds-shadow-raised)] sm:h-[38px] sm:px-5 sm:text-[15px]"
          >
            הוספת עסק<span className="hidden sm:inline">&nbsp;חינם</span>
          </Link>
          <button type="button" className={cn(CIRCLE, "hidden lg:flex")} onClick={onOpenAssistant} aria-label="העוזר החכם">
            <Bot className="h-4 w-4" />
          </button>
          <div className="hidden lg:block"><SearchPopover /></div>
        </div>
      </div>
    </header>
  );
}
