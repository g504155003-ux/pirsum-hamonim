/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import About from './pages/About';
import AccessibilityStatement from './pages/AccessibilityStatement';
import Admin from './pages/Admin';
import AgentSearch from './pages/AgentSearch';
import Business from './pages/Business';
import BusinessMap from './pages/BusinessMap';
import CategoryCity from './pages/CategoryCity';
import Contact from './pages/Contact';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import JoinUs from './pages/JoinUs';
import PdfViewer from './pages/PdfViewer';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Search from './pages/Search';
import TermsOfService from './pages/TermsOfService';
import unsubscribe from './pages/unsubscribe';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "AccessibilityStatement": AccessibilityStatement,
    "Admin": Admin,
    "AgentSearch": AgentSearch,
    "Business": Business,
    "BusinessMap": BusinessMap,
    "CategoryCity": CategoryCity,
    "Contact": Contact,
    "Dashboard": Dashboard,
    "Directory": Directory,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "Home": Home,
    "JoinUs": JoinUs,
    "PdfViewer": PdfViewer,
    "PrivacyPolicy": PrivacyPolicy,
    "Search": Search,
    "TermsOfService": TermsOfService,
    "unsubscribe": unsubscribe,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};