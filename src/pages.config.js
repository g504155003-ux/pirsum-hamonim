import About from './pages/About';
import Admin from './pages/Admin';
import Business from './pages/Business';
import Contact from './pages/Contact';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import PdfViewer from './pages/PdfViewer';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Search from './pages/Search';
import TermsOfService from './pages/TermsOfService';
import unsubscribe from './pages/unsubscribe';
import Home from './pages/Home';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Admin": Admin,
    "Business": Business,
    "Contact": Contact,
    "Dashboard": Dashboard,
    "Directory": Directory,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "PdfViewer": PdfViewer,
    "PrivacyPolicy": PrivacyPolicy,
    "Search": Search,
    "TermsOfService": TermsOfService,
    "unsubscribe": unsubscribe,
    "Home": Home,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};