import About from './pages/About';
import Contact from './pages/Contact';
import Directory from './pages/Directory';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import PdfViewer from './pages/PdfViewer';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import unsubscribe from './pages/unsubscribe';
import Admin from './pages/Admin';
import Business from './pages/Business';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Search from './pages/Search';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Contact": Contact,
    "Directory": Directory,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "PdfViewer": PdfViewer,
    "PrivacyPolicy": PrivacyPolicy,
    "TermsOfService": TermsOfService,
    "unsubscribe": unsubscribe,
    "Admin": Admin,
    "Business": Business,
    "Dashboard": Dashboard,
    "Home": Home,
    "Search": Search,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};