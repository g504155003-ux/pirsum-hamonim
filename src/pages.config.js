import About from './pages/About';
import Contact from './pages/Contact';
import Directory from './pages/Directory';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import PdfViewer from './pages/PdfViewer';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import unsubscribe from './pages/unsubscribe';
import Business from './pages/Business';
import Search from './pages/Search';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Admin from './pages/Admin';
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
    "Business": Business,
    "Search": Search,
    "Dashboard": Dashboard,
    "Home": Home,
    "Admin": Admin,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};