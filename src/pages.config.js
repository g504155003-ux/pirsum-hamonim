import About from './pages/About';
import Business from './pages/Business';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import Admin from './pages/Admin';
import Dashboard from './pages/Dashboard';
import PdfViewer from './pages/PdfViewer';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Business": Business,
    "Contact": Contact,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "Home": Home,
    "Admin": Admin,
    "Dashboard": Dashboard,
    "PdfViewer": PdfViewer,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};