import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Building2, MapPin, Home, RefreshCw, Info } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// מה שמוגדר hardcoded בכפתור הניווט (מ-CategoryCityLinks)
const HARDCODED_CITIES = ['ארצי','ירושלים','בני ברק','בית שמש','מודיעין עילית','ביתר עילית','אלעד','רכסים','עמנואל','קריית יערים','תפרח','אשדוד','פתח תקווה','נתניה','חיפה','צפת','טבריה','נתיבות','אופקים','אשקלון','קריית גת','רחובות','רמלה','לוד','בית שאן','ערד','יבנאל','חריש','גבעת זאב','קריית מלאכי','קריית שמונה','חדרה','רעננה','כפר סבא','הרצליה','תל אביב - יפו','בת ים','חולון','ראשון לציון','רמת גן','גבעתיים','פרדס חנה','זכרון יעקב','טירת כרמל','נהריה','עפולה','נצרת עילית','דימונה','שדרות','אילת','גני מודיעין','כוכב יעקב','כפר חב"ד','יד בנימין','מירון','עמוקה','יסוד המעלה'];

const HARDCODED_NEIGHBORHOODS = {
    'ירושלים': ['מאה שערים','גאולה','בית ישראל','הבוכרים','מקור ברוך','סנהדריה','סנהדריה מורחבת','רוממה','הר נוף','רמת שלמה','שמואל הנביא','בית וגן','נווה יעקב','קריית בעלז','קריית צאנז ירושלים','גבעת שאול','רמת אשכול','מעלות דפנה','גבעת המבתר','רמות','קריית משה ירושלים','קריית מטרסדורף'],
    'בני ברק': ['רמת אלחנן','קריית הרצוג','פרדס כץ','שיכון ו','שיכון ג','קריית ויז\'ניץ','קריית נדבורנה'],
    'בית שמש': ['רמת בית שמש א','רמת בית שמש ב','רמת בית שמש ג','רמת בית שמש ד','רמת בית שמש ה','חפציבה','הקריה החרדית'],
    'מודיעין עילית': ['קריית ספר','ברכפלד','אחוזת ברכפלד'],
    'ביתר עילית': ['גבעה A','גבעה B','גבעה C','גבעה D'],
};

const TYPE_LABELS = {
    category: { label: 'קטגוריה', icon: Building2, color: 'bg-teal-50 text-teal-700 border-teal-200' },
    city: { label: 'עיר', icon: MapPin, color: 'bg-blue-50 text-blue-700 border-blue-200' },
    neighborhood: { label: 'שכונה', icon: Home, color: 'bg-purple-50 text-purple-700 border-purple-200' },
};

function AddForm({ onAdd, onBulkAdd, existingCities }) {
    const [type, setType] = useState('category');
    const [name, setName] = useState('');
    const [parentCity, setParentCity] = useState('');
    const [bulkMode, setBulkMode] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [importing, setImporting] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd({ type, name: name.trim(), parent_city: type === 'neighborhood' ? parentCity.trim() : undefined, is_active: true });
        setName('');
        setParentCity('');
    };

    const handleBulkImport = async (e) => {
        e.preventDefault();
        const names = bulkText.split(/[\n,،]/).map(s => s.trim()).filter(Boolean);
        if (names.length === 0) return;
        setImporting(true);
        await onBulkAdd(names.map(n => ({ type, name: n, parent_city: type === 'neighborhood' ? parentCity.trim() : undefined, is_active: true })));
        setBulkText('');
        setImporting(false);
    };

    return (
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
            {/* שורה עליונה: סוג + toggle */}
            <div className="flex flex-wrap gap-3 items-center">
                <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-600">סוג</label>
                    <select
                        value={type}
                        onChange={e => setType(e.target.value)}
                        className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                        <option value="category">קטגוריה</option>
                        <option value="city">עיר</option>
                        <option value="neighborhood">שכונה</option>
                    </select>
                </div>
                <div className="flex gap-2 mt-4">
                    <button
                        type="button"
                        onClick={() => setBulkMode(false)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${!bulkMode ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
                    >
                        יחיד
                    </button>
                    <button
                        type="button"
                        onClick={() => setBulkMode(true)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${bulkMode ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
                    >
                        ייבוא מרובה
                    </button>
                </div>
            </div>

            {!bulkMode ? (
                <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end">
                    <div className="flex flex-col gap-1 flex-1 min-w-[160px]">
                        <label className="text-xs font-medium text-slate-600">שם</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder={type === 'category' ? 'שם הקטגוריה...' : type === 'city' ? 'שם העיר...' : 'שם השכונה...'}
                            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                            dir="rtl"
                        />
                    </div>
                    {type === 'neighborhood' && (
                        <div className="flex flex-col gap-1 min-w-[140px]">
                            <label className="text-xs font-medium text-slate-600">עיר אם</label>
                            <input
                                type="text"
                                value={parentCity}
                                onChange={e => setParentCity(e.target.value)}
                                placeholder="שם העיר..."
                                list="cities-list"
                                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                                dir="rtl"
                            />
                            <datalist id="cities-list">
                                {existingCities.map(c => <option key={c} value={c} />)}
                            </datalist>
                        </div>
                    )}
                    <Button type="submit" size="sm" className="bg-teal-600 hover:bg-teal-700 text-white">
                        <Plus className="w-4 h-4 ml-1" />
                        הוסף
                    </Button>
                </form>
            ) : (
                <form onSubmit={handleBulkImport} className="space-y-3">
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-slate-600">
                            הכנס שמות — כל שם בשורה חדשה, או מופרדים בפסיק
                        </label>
                        <textarea
                            value={bulkText}
                            onChange={e => setBulkText(e.target.value)}
                            placeholder={`לדוגמה:\nצלמים\nמאפיות\nמוסדות חינוך`}
                            rows={5}
                            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-y"
                            dir="rtl"
                        />
                        <p className="text-xs text-slate-400">
                            {bulkText.split(/[\n,،]/).map(s => s.trim()).filter(Boolean).length} פריטים לייבוא
                        </p>
                    </div>
                    {type === 'neighborhood' && (
                        <div className="flex flex-col gap-1 min-w-[140px]">
                            <label className="text-xs font-medium text-slate-600">עיר אם (לכולן)</label>
                            <input
                                type="text"
                                value={parentCity}
                                onChange={e => setParentCity(e.target.value)}
                                placeholder="שם העיר..."
                                list="cities-list"
                                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                                dir="rtl"
                            />
                        </div>
                    )}
                    <Button type="submit" disabled={importing} size="sm" className="bg-teal-600 hover:bg-teal-700 text-white">
                        <Plus className="w-4 h-4 ml-1" />
                        {importing ? 'מייבא...' : 'ייבא הכל'}
                    </Button>
                </form>
            )}
        </div>
    );
}

export default function AdminMenuConfig() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    const loadingRef = useRef(false);

    const load = async () => {
        if (loadingRef.current) return;
        loadingRef.current = true;
        setLoading(true);
        try {
            const data = await base44.entities.MenuConfig.list();
            setItems(data || []);
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    };

    useEffect(() => {
        let cancelled = false;
        if (loadingRef.current) return;
        loadingRef.current = true;
        setLoading(true);
        base44.entities.MenuConfig.list().then(data => {
            if (!cancelled) setItems(data || []);
        }).finally(() => {
            if (!cancelled) setLoading(false);
            loadingRef.current = false;
        });
        return () => { cancelled = true; };
    }, []);

    const handleAdd = async (data) => {
        const created = await base44.entities.MenuConfig.create(data);
        setItems(prev => [...prev, created]);
    };

    const handleBulkAdd = async (dataArray) => {
        const created = await base44.entities.MenuConfig.bulkCreate(dataArray);
        setItems(prev => [...prev, ...(created || [])]);
    };

    const handleDelete = async (id) => {
        if (!confirm('האם למחוק?')) return;
        await base44.entities.MenuConfig.delete(id);
        setItems(prev => prev.filter(i => i.id !== id));
    };

    // כל הערים: מובנות + שנוספו דרך התפריט
    const existingCities = [...new Set([...HARDCODED_CITIES, ...items.filter(i => i.type === 'city').map(i => i.name)])];

    const filtered = filter === 'all' ? items : items.filter(i => i.type === filter);

    const grouped = {
        category: filtered.filter(i => i.type === 'category'),
        city: filtered.filter(i => i.type === 'city'),
        neighborhood: filtered.filter(i => i.type === 'neighborhood'),
    };

    // מה שמוצג בכפתור כבר (hardcoded)
    const hardcodedCitiesSet = new Set(HARDCODED_CITIES);
    const configCities = items.filter(i => i.type === 'city').map(i => i.name);
    const configCategories = items.filter(i => i.type === 'category').map(i => i.name);
    const configNeighborhoodsByCity = {};
    items.filter(i => i.type === 'neighborhood').forEach(i => {
        if (!configNeighborhoodsByCity[i.parent_city]) configNeighborhoodsByCity[i.parent_city] = [];
        configNeighborhoodsByCity[i.parent_city].push(i.name);
    });

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><Building2 className="w-5 h-5 text-teal-600" /></div>
                        ניהול תפריט "כל העסקים"
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={load}>
                        <RefreshCw className="w-4 h-4" />
                    </Button>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                    הוסף קטגוריות, ערים ושכונות נוספות לכפתור "כל העסקים והצטרפות לפרסום". הנתונים מתווספים אוטומטית לסיטמאפ.
                </p>
            </CardHeader>
            <CardContent className="p-6 space-y-6">

                {/* סקשן: מה כבר מוצג בכפתור (hardcoded) */}
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
                        <Info className="w-4 h-4" />
                        מה כבר מוצג בכפתור הניווט (מובנה במערכת)
                    </div>
                    <div>
                        <p className="text-xs text-blue-600 font-medium mb-1.5 flex items-center gap-1"><MapPin className="w-3 h-3" /> ערים ({HARDCODED_CITIES.length})</p>
                        <div className="flex flex-wrap gap-1.5">
                            {HARDCODED_CITIES.map(city => (
                                <span key={city} className={`px-2 py-0.5 rounded-full text-xs border ${configCities.includes(city) ? 'bg-green-100 text-green-700 border-green-200' : 'bg-white text-blue-700 border-blue-200'}`}>
                                    {city}
                                    {configCities.includes(city) && <span className="mr-1 text-green-500">✓ גם בתפריט</span>}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div>
                        <p className="text-xs text-blue-600 font-medium mb-1.5 flex items-center gap-1"><Home className="w-3 h-3" /> שכונות מובנות (לפי עיר ראשית)</p>
                        <div className="space-y-1">
                            {Object.entries(HARDCODED_NEIGHBORHOODS).map(([city, hoods]) => (
                                <div key={city} className="text-xs text-blue-700">
                                    <span className="font-semibold">{city}:</span>{' '}
                                    <span className="text-blue-500">{hoods.join('، ')}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <p className="text-xs text-blue-400 mt-1">קטגוריות מגיעות אוטומטית מהעסקים הפעילים ומישות "Category"</p>
                </div>

                <AddForm onAdd={handleAdd} onBulkAdd={handleBulkAdd} existingCities={existingCities} />

                {/* Filter tabs */}
                <div className="flex gap-2">
                    {[['all','הכל'], ['category','קטגוריות'], ['city','ערים'], ['neighborhood','שכונות']].map(([val, label]) => (
                        <button
                            key={val}
                            onClick={() => setFilter(val)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === val ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                            {label}
                            <span className="mr-1 text-xs opacity-70">
                                ({val === 'all' ? items.length : items.filter(i => i.type === val).length})
                            </span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="text-center py-8 text-slate-400">טוען...</div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl">
                        לא נוספו פריטים עדיין
                    </div>
                ) : (
                    <div className="space-y-4">
                        {(['category', 'city', 'neighborhood'] ).map(type => {
                            const typeItems = grouped[type];
                            if (typeItems.length === 0) return null;
                            const { label, icon: Icon, color } = TYPE_LABELS[type];
                            return (
                                <div key={type}>
                                    <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                                        <Icon className="w-4 h-4" />
                                        {label}ות ({typeItems.length})
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {typeItems.map(item => (
                                            <div key={item.id} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm ${color}`}>
                                                <span>{item.name}</span>
                                                {item.parent_city && <span className="text-xs opacity-60">({item.parent_city})</span>}
                                                <button
                                                    onClick={() => handleDelete(item.id)}
                                                    className="hover:text-red-600 transition-colors mr-1"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}