import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, MapPin, Tag, Home, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

const SITEMAP_FUNCTION = 'sitemap';

// שכונות סטטיות (זהות ל-CategoryCityLinks)
const STATIC_NEIGHBORHOODS = {
    'ירושלים': ['מאה שערים','גאולה','בית ישראל','הבוכרים','מקור ברוך','סנהדריה','סנהדריה מורחבת','רוממה','הר נוף','רמת שלמה','שמואל הנביא','בית וגן','נווה יעקב','קריית בעלז','קריית צאנז ירושלים','גבעת שאול','רמת אשכול','מעלות דפנה','גבעת המבתר','רמות','קריית משה ירושלים','קריית מטרסדורף'],
    'בני ברק': ['רמת אלחנן','קריית הרצוג','פרדס כץ','שיכון ו','שיכון ג',"קריית ויז'ניץ",'קריית נדבורנה'],
    'בית שמש': ['רמת בית שמש א','רמת בית שמש ב','רמת בית שמש ג','רמת בית שמש ד','רמת בית שמש ה','חפציבה','הקריה החרדית'],
    'מודיעין עילית': ['קריית ספר','ברכפלד','אחוזת ברכפלד'],
    'ביתר עילית': ['גבעה A','גבעה B','גבעה C','גבעה D'],
    'אלעד': ['מרכז העיר אלעד','נוף איילון','שער העיר'],
    'רכסים': ['רכסים מרכז','שכונת הפרחים'],
    'עמנואל': ['עמנואל מרכז','נווה אורנים'],
    'קריית יערים': ['טלז סטון מרכז'],
    'תפרח': ['תפרח מרכז'],
    'אשדוד': ['רובע ג','רובע ז','רובע ח','רובע יג'],
    'פתח תקווה': ['הדר גנים','עמישב'],
    'נתניה': ['קריית צאנז נתניה','רמת אפרים','קריית נורדאו'],
    'חיפה': ['הדר חיפה','נווה שאנן חיפה'],
    'צפת': ['קריית חב"ד צפת','כנען'],
    'טבריה': ['קריית שמואל טבריה'],
    'נתיבות': ['נווה שרון','נווה נוי'],
    'אופקים': ['שפירא','מישור הגפן'],
    'אשקלון': ['ברנע'],
    'קריית גת': ['כרמי גת'],
    'רחובות': ['קריית משה רחובות'],
    'רמלה': ['קריית האמנים','שכונת גני דן'],
    'לוד': ['רמת אשכול לוד','גני איילון'],
    'בית שאן': ['קריית רבין'],
    'ערד': ['רננים','חלמיש'],
    'חריש': ['הפרחים חריש','אבני חן'],
    'גבעת זאב': ['גבעת זאב מרכז','אגוז'],
    'קריית מלאכי': ['קריית שמואל קריית מלאכי'],
    'קריית שמונה': ['קריית יוסף'],
    'חדרה': ['גבעת אולגה'],
    'רעננה': ['קריית שרת רעננה'],
    'כפר סבא': ['שכונת עליה'],
    'הרצליה': ['נווה ישראל'],
    'תל אביב - יפו': ['נווה שאנן תל אביב','יד אליהו'],
    'בת ים': ['רמת הנשיא'],
    'חולון': ['קריית שרת חולון'],
    'ראשון לציון': ['רמת אליהו'],
    'רמת גן': ['שכונת הבילויים'],
    'גבעתיים': ['גבעת רמב"ם'],
    'פרדס חנה': ['נווה אשר'],
    'זכרון יעקב': ['שכונת מול היקב'],
    'טירת כרמל': ['גלי כרמל'],
    'נהריה': ['עין שרה'],
    'עפולה': ['עפולה עילית'],
    'נצרת עילית': ['הר יונה'],
    'דימונה': ['שכונת השחר'],
    'שדרות': ['שכונת האחוזה'],
    'אילת': ['שחמון'],
    'גני מודיעין': ['גני מודיעין מרכז'],
    'כוכב יעקב': ['כוכב יעקב מרכז'],
    'כפר חב"ד': ['כפר חב"ד א','כפר חב"ד ב'],
    'יד בנימין': ['יד בנימין מרכז'],
    'מירון': ['מירון מרכז'],
    'עמוקה': ['עמוקה מרכז'],
    'יסוד המעלה': ['יסוד המעלה מרכז'],
    'יבנאל': ['יבנאל המושבה'],
};

export default function AdminCategoryCity() {
    const [categories, setCategories] = useState([]);
    const [cities, setCities] = useState([]);
    const [newCategory, setNewCategory] = useState('');
    const [newCity, setNewCity] = useState('');
    const [newNeighborhood, setNewNeighborhood] = useState('');
    const [selectedCityForNeighborhood, setSelectedCityForNeighborhood] = useState('');
    const [expandedCity, setExpandedCity] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [sitemapStatus, setSitemapStatus] = useState('');

    // City neighborhoods stored in SystemSetting
    const [cityNeighborhoods, setCityNeighborhoods] = useState({}); // { cityName: [hood1, hood2] }
    const [neighborhoodSetting, setNeighborhoodSetting] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        const [catsData, citiesData, hoods] = await Promise.all([
            base44.entities.Category.list(undefined, 500),
            base44.entities.City.list(undefined, 500),
            base44.entities.SystemSetting.filter({ key: 'city_neighborhoods' }).catch(() => []),
        ]);
        setCategories(catsData || []);
        setCities(citiesData || []);
        if (hoods && hoods.length > 0) {
            setNeighborhoodSetting(hoods[0]);
            try {
                setCityNeighborhoods(JSON.parse(hoods[0].value || '{}'));
            } catch {
                setCityNeighborhoods({});
            }
        } else {
            setCityNeighborhoods({});
            setNeighborhoodSetting(null);
        }
        setLoading(false);
    };

    const saveNeighborhoods = async (updated) => {
        const value = JSON.stringify(updated);
        if (neighborhoodSetting) {
            await base44.entities.SystemSetting.update(neighborhoodSetting.id, { value });
        } else {
            const created = await base44.entities.SystemSetting.create({ key: 'city_neighborhoods', value });
            setNeighborhoodSetting(created);
        }
        setCityNeighborhoods(updated);
    };

    const handleAddCategory = async () => {
        const name = newCategory.trim();
        if (!name) return;
        setSaving(true);
        await base44.entities.Category.create({ name });
        setNewCategory('');
        await loadData();
        setSaving(false);
    };

    const handleDeleteCategory = async (id) => {
        if (!confirm('למחוק קטגוריה זו?')) return;
        await base44.entities.Category.delete(id);
        await loadData();
    };

    const handleAddCity = async () => {
        const name = newCity.trim();
        if (!name) return;
        setSaving(true);
        await base44.entities.City.create({ name });
        setNewCity('');
        await loadData();
        setSaving(false);
    };

    const handleDeleteCity = async (id, cityName) => {
        if (!confirm('למחוק עיר זו? שכונותיה יימחקו גם כן.')) return;
        await base44.entities.City.delete(id);
        const updated = { ...cityNeighborhoods };
        delete updated[cityName];
        await saveNeighborhoods(updated);
        await loadData();
    };

    const handleAddNeighborhood = async () => {
        const hood = newNeighborhood.trim();
        const city = selectedCityForNeighborhood;
        if (!hood || !city) return;
        setSaving(true);
        const current = cityNeighborhoods[city] || [];
        if (current.includes(hood)) { setSaving(false); return; }
        const updated = { ...cityNeighborhoods, [city]: [...current, hood] };
        await saveNeighborhoods(updated);
        setNewNeighborhood('');
        setSaving(false);
    };

    const handleDeleteNeighborhood = async (cityName, hood) => {
        const updated = {
            ...cityNeighborhoods,
            [cityName]: (cityNeighborhoods[cityName] || []).filter(h => h !== hood)
        };
        await saveNeighborhoods(updated);
    };

    const handleUpdateSitemap = async () => {
        setSitemapStatus('מעדכן...');
        try {
            await base44.functions.invoke(SITEMAP_FUNCTION, {});
            setSitemapStatus('✅ ה-Sitemap עודכן בהצלחה!');
        } catch (e) {
            setSitemapStatus('❌ שגיאה בעדכון Sitemap: ' + e.message);
        }
        setTimeout(() => setSitemapStatus(''), 4000);
    };

    if (loading) return <div className="py-8 text-center text-slate-400">טוען...</div>;

    return (
        <div className="space-y-6" dir="rtl">

            {/* Categories */}
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><Tag className="w-5 h-5 text-teal-600" /></div>
                        קטגוריות
                        <Badge className="bg-teal-100 text-teal-700 border-0">{categories.length}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="flex gap-2 mb-4">
                        <input
                            value={newCategory}
                            onChange={e => setNewCategory(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
                            placeholder="שם קטגוריה חדשה..."
                            className="flex-1 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                        />
                        <Button onClick={handleAddCategory} disabled={saving || !newCategory.trim()} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl">
                            <Plus className="w-4 h-4 ml-1" />הוסף
                        </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto">
                        {categories.sort((a, b) => a.name.localeCompare(b.name, 'he')).map(cat => (
                            <div key={cat.id} className="flex items-center gap-1 bg-slate-100 rounded-full px-3 py-1 text-sm">
                                <span>{cat.name}</span>
                                <button onClick={() => handleDeleteCategory(cat.id)} className="text-slate-400 hover:text-red-500 transition-colors mr-1">
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Cities */}
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-blue-50 p-2 rounded-lg"><MapPin className="w-5 h-5 text-blue-600" /></div>
                        ערים
                        <Badge className="bg-blue-100 text-blue-700 border-0">{cities.length}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="flex gap-2 mb-4">
                        <input
                            value={newCity}
                            onChange={e => setNewCity(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddCity()}
                            placeholder="שם עיר חדשה..."
                            className="flex-1 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        <Button onClick={handleAddCity} disabled={saving || !newCity.trim()} className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">
                            <Plus className="w-4 h-4 ml-1" />הוסף
                        </Button>
                    </div>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {cities.sort((a, b) => a.name.localeCompare(b.name, 'he')).map(city => {
                            // מיזוג שכונות סטטיות + דינמיות (ללא כפילויות)
                            const staticHoods = STATIC_NEIGHBORHOODS[city.name] || [];
                            const dynamicHoods = cityNeighborhoods[city.name] || [];
                            const hoods = [...new Set([...staticHoods, ...dynamicHoods])];
                            const isExpanded = expandedCity === city.id;
                            return (
                                <div key={city.id} className="border border-slate-100 rounded-xl overflow-hidden">
                                    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 hover:bg-slate-100 transition-colors">
                                        <div className="flex items-center gap-2 cursor-pointer flex-1" onClick={() => setExpandedCity(isExpanded ? null : city.id)}>
                                            <span className="font-medium text-sm">{city.name}</span>
                                            {hoods.length > 0 && <Badge className="bg-purple-100 text-purple-700 border-0 text-xs">{hoods.length} שכונות</Badge>}
                                            {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                                        </div>
                                        <button onClick={() => handleDeleteCity(city.id, city.name)} className="text-slate-400 hover:text-red-500 transition-colors">
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    {isExpanded && (
                                        <div className="p-4 border-t border-slate-100 bg-white">
                                            <div className="flex gap-2 mb-3">
                                                <input
                                                    value={selectedCityForNeighborhood === city.name ? newNeighborhood : ''}
                                                    onChange={e => { setSelectedCityForNeighborhood(city.name); setNewNeighborhood(e.target.value); }}
                                                    onKeyDown={e => e.key === 'Enter' && selectedCityForNeighborhood === city.name && handleAddNeighborhood()}
                                                    placeholder={`הוסף שכונה ל${city.name}...`}
                                                    className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                                                />
                                                <Button
                                                    size="sm"
                                                    onClick={() => { setSelectedCityForNeighborhood(city.name); handleAddNeighborhood(); }}
                                                    disabled={saving}
                                                    className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                </Button>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {hoods.map(hood => {
                                                    const isStatic = (STATIC_NEIGHBORHOODS[city.name] || []).includes(hood);
                                                    return (
                                                        <div key={hood} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs border ${isStatic ? 'bg-slate-50 border-slate-200 text-slate-500' : 'bg-purple-50 border-purple-100 text-purple-700'}`}>
                                                            <Home className={`w-3 h-3 ${isStatic ? 'text-slate-400' : 'text-purple-400'}`} />
                                                            <span>{hood}</span>
                                                            {!isStatic && (
                                                                <button onClick={() => handleDeleteNeighborhood(city.name, hood)} className="text-purple-300 hover:text-red-500 transition-colors mr-0.5">
                                                                    <Trash2 className="w-2.5 h-2.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                                {hoods.length === 0 && <span className="text-xs text-slate-400">אין שכונות עדיין</span>}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Sitemap Update */}
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-green-50 p-2 rounded-lg"><RefreshCw className="w-5 h-5 text-green-600" /></div>
                        עדכון Sitemap לגוגל
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <p className="text-sm text-slate-500 mb-4">לאחר הוספת קטגוריות, ערים או שכונות - עדכן את ה-Sitemap כדי שגוגל יאנדקס את הדפים החדשים.</p>
                    <div className="flex items-center gap-4">
                        <Button onClick={handleUpdateSitemap} className="bg-green-600 hover:bg-green-700 text-white rounded-xl">
                            <RefreshCw className="w-4 h-4 ml-2" />
                            עדכן Sitemap עכשיו
                        </Button>
                        {sitemapStatus && (
                            <span className={`text-sm font-medium ${sitemapStatus.startsWith('✅') ? 'text-green-600' : sitemapStatus.startsWith('❌') ? 'text-red-600' : 'text-slate-500'}`}>
                                {sitemapStatus}
                            </span>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}