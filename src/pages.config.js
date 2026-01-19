import About from './pages/About';
import Admin from './pages/Admin';
import Business from './pages/Business';
import Contact from './pages/Contact';
import Dashboard from './pages/Dashboard';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import PdfViewer from './pages/PdfViewer';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import unsubscribe from './pages/unsubscribe';
import Search from './pages/Search';
import Directory from './pages/Directory';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Admin": Admin,
    "Business": Business,
    "Contact": Contact,
    "Dashboard": Dashboard,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "Home": Home,
    "PdfViewer": PdfViewer,
    "PrivacyPolicy": PrivacyPolicy,
    "TermsOfService": TermsOfService,
    "unsubscribe": unsubscribe,
    "Search": Search,
    "Directory": Directory,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};