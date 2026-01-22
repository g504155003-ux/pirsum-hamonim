import About from './pages/About';
import Business from './pages/Business';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import PdfViewer from './pages/PdfViewer';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Search from './pages/Search';
import TermsOfService from './pages/TermsOfService';
import unsubscribe from './pages/unsubscribe';
import Admin from './pages/Admin';
import Contact from './pages/Contact';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Business": Business,
    "Dashboard": Dashboard,
    "Directory": Directory,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "Home": Home,
    "PdfViewer": PdfViewer,
    "PrivacyPolicy": PrivacyPolicy,
    "Search": Search,
    "TermsOfService": TermsOfService,
    "unsubscribe": unsubscribe,
    "Admin": Admin,
    "Contact": Contact,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};