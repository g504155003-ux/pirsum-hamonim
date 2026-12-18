// App shell: providers, router and every page route
import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import AllReviews from './pages/AllReviews';
import DesignSystem from './pages/DesignSystem';
import BusinessPageEditor from './pages/BusinessPageEditor';
import SiteIndex from './pages/SiteIndex';
import BusinessSeoPage from './pages/BusinessSeoPage';
import BusinessClean from './pages/BusinessClean';
import CategoryCity from './pages/CategoryCity';
import SyncDashboard from './pages/SyncDashboard';
import SearchConsole from './pages/SearchConsole';
import PriceComparison from './pages/PriceComparison';
import ShoppingList from './pages/ShoppingList';
import Alephon from './pages/Alephon';
import VerifyEmail from './pages/VerifyEmail';
import OAuthConsent from './pages/OAuthConsent';
import VerifyNewsletter from './pages/VerifyNewsletter';
import WhatsAppTrack from './pages/WhatsAppTrack';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminSearchLab from './pages/AdminSearchLab';
import GoogleAnalytics from './pages/GoogleAnalytics';
import TrafficReport from './pages/TrafficReport';
import CommunicationLog from './pages/CommunicationLog';
import GmailConnectors from './pages/GmailConnectors';
import AdminPromoBusinesses from './pages/AdminPromoBusinesses';
import AdminProductCategories from './pages/AdminProductCategories';
import AdminProductMerges from './pages/AdminProductMerges';
import AdminPriceFeedback from './pages/AdminPriceFeedback';
import AdminWeeklyNewsletter from './pages/AdminWeeklyNewsletter';
import NewsletterViewer from './pages/NewsletterViewer';
import AdminNotificationMatrix from './pages/AdminNotificationMatrix';
import LandingPageEditor from './pages/LandingPageEditor';
import JoinUsPage from './pages/JoinUs';
import NotificationPreferencesPage from './pages/NotificationPreferencesPage';
import ExtendPromo from './pages/ExtendPromo';
import StandaloneLandingPage from './pages/StandaloneLandingPage';
import LandingPageLegacyRedirect from './components/landing/LandingPageLegacyRedirect';
import EmailDesigner from './pages/EmailDesigner';
import EmailDesignerHome from './pages/EmailDesignerHome';
import EmailTemplates from './pages/EmailTemplates';
import EmailDrafts from './pages/EmailDrafts';
import EmailSent from './pages/EmailSent';
import EmailContacts from './pages/EmailContacts';
import DesignerAuthGate from './components/email-designer/DesignerAuthGate';
import UserGuide from './pages/UserGuide';
import VideoGuide from './pages/VideoGuide';
import CategoryBrowse from './pages/CategoryBrowse';
import BusinessRanking from './pages/BusinessRanking';
import NewestBusinesses from './pages/NewestBusinesses';
import AllDeals from './pages/AllDeals';
import AllCategories from './pages/AllCategories';
import GoogleCalendarMonthly from './pages/GoogleCalendarMonthly';
import TzintukSettings from './pages/TzintukSettings';
import TzintukAdmin from './pages/TzintukAdmin';
import TzintukCalendarInfo from './pages/TzintukCalendarInfo';
import PriceComparisonGuide from './pages/PriceComparisonGuide';
import ServiceFinder from './pages/ServiceFinder';
import Articles from './pages/Articles';
import ArticlePage from './pages/ArticlePage';
import MyArticlesArea from './pages/MyArticlesArea';
import BusinessActionPage from './pages/BusinessActionPage';
import AdminArticles from './pages/AdminArticles';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <MainPage />
        </LayoutWrapper>
      } />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="/design-system" element={<DesignSystem />} />
      <Route path="/BusinessPageEditor" element={<LayoutWrapper currentPageName="BusinessPageEditor"><BusinessPageEditor /></LayoutWrapper>} />
      <Route path="/AllReviews" element={<LayoutWrapper currentPageName="AllReviews"><AllReviews /></LayoutWrapper>} />
      <Route path="/SiteIndex" element={<LayoutWrapper currentPageName="SiteIndex"><SiteIndex /></LayoutWrapper>} />
      <Route path="/b/:slug" element={<LayoutWrapper currentPageName="Business"><BusinessClean /></LayoutWrapper>} />
      <Route path="/c/:slug" element={<LayoutWrapper currentPageName="CategoryCity"><CategoryCity /></LayoutWrapper>} />
      <Route path="/Alephon" element={<LayoutWrapper currentPageName="Alephon"><Alephon /></LayoutWrapper>} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/oauth/consent" element={<OAuthConsent />} />
      <Route path="/extend-promo" element={<LayoutWrapper currentPageName="ExtendPromo"><ExtendPromo /></LayoutWrapper>} />
      <Route path="/notification-preferences" element={<LayoutWrapper currentPageName="NotificationPreferencesPage"><NotificationPreferencesPage /></LayoutWrapper>} />
      <Route path="/verify-newsletter" element={<VerifyNewsletter />} />
      <Route path="/wa/:shortId" element={<WhatsAppTrack />} />
      <Route path="/פרטי/:landingPageId" element={<LandingPageLegacyRedirect />} />
      <Route path="/lp/:businessSlug/:pageSlug" element={<StandaloneLandingPage />} />
      <Route path="/AdminAnalytics" element={<LayoutWrapper currentPageName="AdminAnalytics"><AdminAnalytics /></LayoutWrapper>} />
      <Route path="/AdminSearchLab" element={<LayoutWrapper currentPageName="AdminSearchLab"><AdminSearchLab /></LayoutWrapper>} />
      <Route path="/GoogleAnalytics" element={<LayoutWrapper currentPageName="GoogleAnalytics"><GoogleAnalytics /></LayoutWrapper>} />
      <Route path="/TrafficReport" element={<LayoutWrapper currentPageName="TrafficReport"><TrafficReport /></LayoutWrapper>} />
      <Route path="/CommunicationLog" element={<LayoutWrapper currentPageName="CommunicationLog"><CommunicationLog /></LayoutWrapper>} />
      <Route path="/GmailConnectors" element={<LayoutWrapper currentPageName="GmailConnectors"><GmailConnectors /></LayoutWrapper>} />
      <Route path="/AdminPromoBusinesses" element={<LayoutWrapper currentPageName="AdminPromoBusinesses"><AdminPromoBusinesses /></LayoutWrapper>} />
      <Route path="/AdminProductCategories" element={<LayoutWrapper currentPageName="AdminProductCategories"><AdminProductCategories /></LayoutWrapper>} />
      <Route path="/AdminProductMerges" element={<LayoutWrapper currentPageName="AdminProductMerges"><AdminProductMerges /></LayoutWrapper>} />
      <Route path="/AdminPriceFeedback" element={<LayoutWrapper currentPageName="AdminPriceFeedback"><AdminPriceFeedback /></LayoutWrapper>} />
      <Route path="/AdminWeeklyNewsletter" element={<LayoutWrapper currentPageName="AdminWeeklyNewsletter"><AdminWeeklyNewsletter /></LayoutWrapper>} />
      <Route path="/newsletter/:issueId" element={<LayoutWrapper currentPageName="NewsletterViewer"><NewsletterViewer /></LayoutWrapper>} />
      <Route path="/AdminNotificationMatrix" element={<LayoutWrapper currentPageName="AdminNotificationMatrix"><AdminNotificationMatrix /></LayoutWrapper>} />
      <Route path="/GoogleCalendarConnect" element={<LayoutWrapper currentPageName="GoogleCalendarMonthly"><GoogleCalendarMonthly /></LayoutWrapper>} />
      <Route path="/GoogleCalendarMonthly" element={<LayoutWrapper currentPageName="GoogleCalendarMonthly"><GoogleCalendarMonthly /></LayoutWrapper>} />
      <Route path="/TzintukSettings" element={<LayoutWrapper currentPageName="TzintukSettings"><TzintukSettings /></LayoutWrapper>} />
      <Route path="/TzintukAdmin" element={<LayoutWrapper currentPageName="TzintukAdmin"><TzintukAdmin /></LayoutWrapper>} />
      <Route path="/TzintukCalendar" element={<LayoutWrapper currentPageName="TzintukCalendar"><TzintukCalendarInfo /></LayoutWrapper>} />
      <Route path="/PriceComparisonGuide" element={<LayoutWrapper currentPageName="PriceComparisonGuide"><PriceComparisonGuide /></LayoutWrapper>} />
      <Route path="/ServiceFinder" element={<LayoutWrapper currentPageName="ServiceFinder"><ServiceFinder /></LayoutWrapper>} />
      <Route path="/articles" element={<LayoutWrapper currentPageName="Articles"><Articles /></LayoutWrapper>} />
      <Route path="/articles/:id" element={<LayoutWrapper currentPageName="ArticlePage"><ArticlePage /></LayoutWrapper>} />
      <Route path="/my-business/:businessId/:action/:method?" element={<LayoutWrapper currentPageName="BusinessAction"><BusinessActionPage /></LayoutWrapper>} />
      <Route path="/MyArticles" element={<LayoutWrapper currentPageName="MyArticles"><MyArticlesArea /></LayoutWrapper>} />
      <Route path="/AdminArticles" element={<LayoutWrapper currentPageName="AdminArticles"><AdminArticles /></LayoutWrapper>} />
      <Route path="/EmailDesigner" element={<LayoutWrapper currentPageName="EmailDesigner"><EmailDesigner /></LayoutWrapper>} />
      <Route path="/EmailDesignerHome" element={<LayoutWrapper currentPageName="EmailDesignerHome"><EmailDesignerHome /></LayoutWrapper>} />
      <Route path="/EmailTemplates" element={<LayoutWrapper currentPageName="EmailTemplates"><DesignerAuthGate><EmailTemplates /></DesignerAuthGate></LayoutWrapper>} />
      <Route path="/EmailDrafts" element={<LayoutWrapper currentPageName="EmailDrafts"><DesignerAuthGate><EmailDrafts /></DesignerAuthGate></LayoutWrapper>} />
      <Route path="/EmailSent" element={<LayoutWrapper currentPageName="EmailSent"><DesignerAuthGate><EmailSent /></DesignerAuthGate></LayoutWrapper>} />
      <Route path="/EmailContacts" element={<LayoutWrapper currentPageName="EmailContacts"><DesignerAuthGate><EmailContacts /></DesignerAuthGate></LayoutWrapper>} />
      <Route path="/UserGuide" element={<LayoutWrapper currentPageName="UserGuide"><UserGuide /></LayoutWrapper>} />
      <Route path="/VideoGuide" element={<LayoutWrapper currentPageName="VideoGuide"><VideoGuide /></LayoutWrapper>} />
<Route path="/LandingPageEditor/:businessId/:landingPageId" element={<LayoutWrapper currentPageName="LandingPageEditor"><LandingPageEditor /></LayoutWrapper>} />
      <Route path="/PriceComparison" element={<LayoutWrapper currentPageName="PriceComparison"><PriceComparison /></LayoutWrapper>} />
      <Route path="/ShoppingList" element={<LayoutWrapper currentPageName="ShoppingList"><ShoppingList /></LayoutWrapper>} />
      <Route path="/SearchConsole" element={<LayoutWrapper currentPageName="SearchConsole"><SearchConsole /></LayoutWrapper>} />
      <Route path="/SyncDashboard" element={<LayoutWrapper currentPageName="SyncDashboard"><SyncDashboard /></LayoutWrapper>} />
      <Route path="/category/:superSlug" element={<LayoutWrapper currentPageName="CategoryBrowse"><CategoryBrowse /></LayoutWrapper>} />
      <Route path="/category/:superSlug/:subSlug" element={<LayoutWrapper currentPageName="CategoryBrowse"><CategoryBrowse /></LayoutWrapper>} />
      <Route path="/rankings/promos" element={<LayoutWrapper currentPageName="BusinessRanking"><AllDeals /></LayoutWrapper>} />
      <Route path="/rankings/:type" element={<LayoutWrapper currentPageName="BusinessRanking"><BusinessRanking /></LayoutWrapper>} />
      <Route path="/newest" element={<LayoutWrapper currentPageName="NewestBusinesses"><NewestBusinesses /></LayoutWrapper>} />
      <Route path="/all-categories" element={<LayoutWrapper currentPageName="AllCategories"><AllCategories /></LayoutWrapper>} />
      <Route path="/JoinUs/:category/:city" element={<LayoutWrapper currentPageName="JoinUs"><JoinUsPage /></LayoutWrapper>} />
      <Route path="/:businessSlug/:categorySlug/:citySlug" element={<LayoutWrapper currentPageName="BusinessSeoPage"><BusinessSeoPage /></LayoutWrapper>} />
      <Route path="/Home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <SonnerToaster position="top-center" richColors />
        <VisualEditAgent />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App