import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Home, LayoutDashboard, Rocket, Shield, Info, Mail, LogIn, User as UserIcon, Heart, HelpCircle } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import AccessibilityMenu from "@/components/AccessibilityMenu";

const clearBusinessIdAndNavigate = (navigate) => {
  const url = new URL(window.location.href);
  url.searchParams.delete('businessId');
  window.history.replaceState({}, '', url.toString());
  navigate(createPageUrl("Home"), { replace: true });
};

export default function Layout({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);

    // PWA Manifest Setup
    useEffect(() => {
      const manifest = {
        name: "פרסום המונים - לעסקים חרדיים",
        short_name: "פרסום המונים",
        description: "מפרסמים ומתפרסמים - קהילת פרסום חרדית",
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#8b5cf6",
        orientation: "portrait",
        dir: "rtl",
        lang: "he",
        icons: [
          {
            src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%238b5cf6'/%3E%3Ctext x='100' y='120' font-size='100' text-anchor='middle' fill='white'%3E🚀%3C/text%3E%3C/svg%3E",
            sizes: "192x192",
            type: "image/svg+xml",
            purpose: "any maskable"
          },
          {
            src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' fill='%238b5cf6'/%3E%3Ctext x='256' y='320' font-size='280' text-anchor='middle' fill='white'%3E🚀%3C/text%3E%3C/svg%3E",
            sizes: "512x512",
            type: "image/svg+xml",
            purpose: "any maskable"
          }
        ]
      };

      const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
      const manifestURL = URL.createObjectURL(manifestBlob);

      let link = document.querySelector('link[rel="manifest"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'manifest';
        document.head.appendChild(link);
      }
      link.href = manifestURL;

      // Add PWA meta tags
      const metaTags = [
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'apple-mobile-web-app-title', content: 'פרסום המונים' },
        { name: 'theme-color', content: '#8b5cf6' },
        { name: 'msapplication-TileColor', content: '#8b5cf6' },
        { name: 'msapplication-tap-highlight', content: 'no' }
      ];

      metaTags.forEach(({ name, content }) => {
        let meta = document.querySelector(`meta[name="${name}"]`);
        if (!meta) {
          meta = document.createElement('meta');
          meta.name = name;
          document.head.appendChild(meta);
        }
        meta.content = content;
      });

      // Add apple touch icon
      let appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
      if (!appleIcon) {
        appleIcon = document.createElement('link');
        appleIcon.rel = 'apple-touch-icon';
        document.head.appendChild(appleIcon);
      }
      appleIcon.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 180'%3E%3Crect width='180' height='180' fill='%238b5cf6' rx='40'/%3E%3Ctext x='90' y='115' font-size='90' text-anchor='middle' fill='white'%3E🚀%3C/text%3E%3C/svg%3E";

      return () => {
        URL.revokeObjectURL(manifestURL);
      };
    }, []);

    // גלילה לראש העמוד בכל מעבר בין דפים
    useEffect(() => {
      window.scrollTo(0, 0);
    }, [location.pathname]);

    useEffect(() => {
      base44.auth.me()
        .then(setUser)
        .catch(() => setUser(null))
        .finally(() => setIsCheckingAuth(false));
    }, [location.pathname]);

  const navItems = [
    { name: "עמוד הבית", path: createPageUrl("Home"), icon: Home },
    { name: "מועדפים", path: createPageUrl("Favorites"), icon: Heart },
  ];

  return (
      <div dir="rtl" className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 font-sans flex flex-col">
        <AccessibilityMenu />
      <style>{`
        :root {
          --primary-purple: #8b5cf6;
          --primary-purple-dark: #7c3aed;
          --primary-purple-light: #a78bfa;
          --purple-gradient: linear-gradient(135deg, #8b5cf6 0%, #a855f7 50%, #c084fc 100%);
          --card-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
          --card-shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        }
        
        .btn-primary {
          background: var(--purple-gradient);
          color: white;
          border: none;
          border-radius: 12px;
          font-weight: 600;
          transition: all 0.3s ease;
          box-shadow: var(--card-shadow);
        }
        
        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: var(--card-shadow-lg);
        }
        
        .card-modern {
          background: white;
          border-radius: 16px;
          box-shadow: var(--card-shadow);
          transition: all 0.3s ease;
        }
        
        .card-modern:hover {
          box-shadow: var(--card-shadow-lg);
          transform: translateY(-2px);
        }
      `}</style>
      
      <header className="bg-white shadow-lg sticky top-0 z-30 border-b border-gray-100">
        <div className="container mx-auto px-3 py-2 md:py-4 flex justify-between items-center">
          <div 
            className="flex items-center gap-2 md:gap-4 cursor-pointer"
            onClick={() => clearBusinessIdAndNavigate(navigate)}
          >
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-lg">
                <Rocket className="text-white w-5 h-5 md:w-7 md:h-7" />
            </div>
            <div>
                <h1 className="text-lg md:text-2xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">פרסום המונים</h1>
                <p className="text-xs md:text-sm text-gray-500 font-medium hidden sm:block">לעסקים חרדיים - מפרסמים ומתפרסמים</p>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((item) => (
              item.name === "עמוד הבית" ? (
                <div
                  key={item.name}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 cursor-pointer ${
                    location.pathname === item.path
                      ? "bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg"
                      : "text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                  }`}
                  onClick={() => clearBusinessIdAndNavigate(navigate)}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </div>
              ) : (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    location.pathname === item.path
                      ? "bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg"
                      : "text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              )
            ))}
            
            {user && (
              <Link
                to={createPageUrl("Dashboard")}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  location.pathname === createPageUrl("Dashboard")
                    ? "bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg"
                    : "text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                לוח בקרה
              </Link>
            )}
            
            {user && user.role === 'admin' && (
              <Link
                to={createPageUrl("Admin")}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  location.pathname === createPageUrl("Admin")
                    ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg"
                    : "text-gray-600 hover:bg-red-50 hover:text-red-600"
                }`}
              >
                <Shield className="w-4 h-4" />
                ניהול
              </Link>
            )}
          </nav>
          
          <div className="flex items-center gap-3">
            {!isCheckingAuth && (
              <>
                {user ? (
                  <>
                    <Link to={createPageUrl("Dashboard")} className="md:hidden">
                      <button className="btn-primary px-4 py-2 rounded-xl text-xs font-bold">
                        פרסם עסק
                      </button>
                    </Link>
                    <div className="hidden md:flex items-center gap-3">
                      <Link to={createPageUrl("Dashboard")}>
                        <button className="btn-primary px-6 py-2.5 rounded-xl text-sm font-bold">
                          פרסם עסק
                        </button>
                      </Link>
                      <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-xl">
                        <UserIcon className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-semibold text-purple-600">{user.full_name}</span>
                      </div>
                      <button 
                        onClick={() => base44.auth.logout()} 
                        className="text-sm text-gray-600 hover:text-gray-800 font-medium"
                      >
                        התנתק
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="hidden md:flex items-center gap-2">
                    <button 
                      onClick={() => base44.auth.redirectToLogin(window.location.href)} 
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                      <LogIn className="w-4 h-4" />
                      התחבר / הירשם
                    </button>
                    <Link to={createPageUrl("Dashboard")}>
                      <button className="btn-primary px-6 py-2.5 rounded-xl text-sm font-bold">
                        פרסם עסק
                      </button>
                    </Link>
                  </div>
                )}
              </>
            )}
            
            <div className="md:hidden">
              {user ? (
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="p-2.5 rounded-xl bg-purple-100 text-purple-600">
                      <LayoutDashboard className="w-6 h-6" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48 z-50" align="end">
                    <div className="flex flex-col gap-2">
                      <Link to={createPageUrl("Dashboard")}>
                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors">
                          <LayoutDashboard className="w-5 h-5 text-purple-600" />
                          <span className="font-semibold text-gray-700">לוח בקרה</span>
                        </button>
                      </Link>
                      <Link to={createPageUrl("Favorites")}>
                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors">
                          <Heart className="w-5 h-5 text-purple-600" />
                          <span className="font-semibold text-gray-700">מועדפים</span>
                        </button>
                      </Link>
                    </div>
                  </PopoverContent>
                </Popover>
              ) : (
                <button 
                  onClick={() => base44.auth.redirectToLogin(window.location.href)}
                  className="p-2.5 rounded-xl bg-purple-100 text-purple-600"
                >
                  <LogIn className="w-6 h-6" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8 flex-grow">
        {children}
      </main>
      
      <footer className="bg-white py-8 border-t border-gray-200 mt-16">
          <div className="container mx-auto px-4 text-center text-gray-500">
            <div className="flex justify-center items-center gap-8 mb-6">
                                  <Link to={createPageUrl("About")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                      <Info className="w-5 h-5" />
                                      אודות
                                  </Link>
                                  <Link to={createPageUrl("PrivacyPolicy")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                      <Shield className="w-5 h-5" />
                                      מדיניות פרטיות
                                  </Link>
                                  <Link to={createPageUrl("TermsOfService")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                      <Shield className="w-5 h-5" />
                                      תקנון האתר
                                  </Link>
                                  <Link to={createPageUrl("FAQ")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                                    <HelpCircle className="w-5 h-5" />
                                                    שאלות ותשובות
                                                </Link>
                                  <Link to={createPageUrl("Contact")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                      <Mail className="w-5 h-5" />
                                      צור קשר
                                  </Link>
                              </div>
            <p className="text-sm font-medium">&copy; {new Date().getFullYear()} פרסום המונים - לעסקים חרדיים. כל הזכויות שמורות.</p>
          </div>
      </footer>
    </div>
  );
}