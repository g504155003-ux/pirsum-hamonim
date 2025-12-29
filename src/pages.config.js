import About from './pages/About';
import Admin from './pages/Admin';
import Contact from './pages/Contact';
import Dashboard from './pages/Dashboard';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import Home from './pages/Home';
import Business from './pages/Business';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Admin": Admin,
    "Contact": Contact,
    "Dashboard": Dashboard,
    "FAQ": FAQ,
    "Favorites": Favorites,
    "Home": Home,
    "Business": Business,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};