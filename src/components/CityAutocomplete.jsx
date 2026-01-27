import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, MapPin, X } from 'lucide-react';
import { Checkbox } from "@/components/ui/checkbox";

const REGIONS = ['מרכז', 'גוש דן', 'צפון', 'דרום', 'ארצי', 'איזור ירושלים'];

// פונקציה לנרמול טקסט - הסרת רווחים, מקפים ותווים מיוחדים
const normalizeText = (text) => {
    if (!text) return '';
    return text.toLowerCase()
        .replace(/\s+/g, '')  // הסרת כל הרווחים
        .replace(/-/g, '')    // הסרת מקפים
        .replace(/'/g, '')    // הסרת גרשיים
        .replace(/"/g, '');   // הסרת גרשיים כפולים
};

// פונקציה לבדיקה אם טקסט מכיל חיפוש (מתעלמת מרווחים ומקפים)
const textContainsSearch = (text, search) => {
    const normalizedText = normalizeText(text);
    const normalizedSearch = normalizeText(search);
    return normalizedText.includes(normalizedSearch);
};

export default function CityAutocomplete({ selectedLocations, onChange }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const [error, setError] = useState('');
    const [allCities, setAllCities] = useState([]);
    const dropdownRef = useRef(null);
    const inputRef = useRef(null);

    // טעינת כל הערים פעם אחת בעת טעינת הקומפוננטה
    useEffect(() => {
        const fetchAllCities = async () => {
            try {
                // מבקש את כל הערים (עד 10000) כדי לעשות סינון לוקלי
                const response = await fetch(
                    'https://data.gov.il/api/3/action/datastore_search?resource_id=5c78e9fa-c2e2-4771-93ff-7f400a12f7ba&limit=10000'
                );
                
                if (!response.ok) {
                    throw new Error('שגיאה בטעינת רשימת הערים');
                }

                const data = await response.json();
                
                if (data.success && data.result && data.result.records) {
                    // שמירת כל שמות הערים הייחודיים
                    const cityNames = data.result.records
                        .map(record => record.שם_ישוב)
                        .filter(name => name && typeof name === 'string')
                        .filter((name, index, self) => self.indexOf(name) === index); // הסרת כפילויות
                    
                    setAllCities(cityNames);
                }
            } catch (err) {
                console.error('Error fetching all cities:', err);
                // אם נכשל - ניתן להמשיך עם חיפוש רגיל דרך ה-API
            }
        };

        fetchAllCities();
    }, []);

    // סגירת dropdown בלחיצה מחוץ לאלמנט
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
                inputRef.current && !inputRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // סינון ערים לפי חיפוש
    useEffect(() => {
        const searchCities = async () => {
            // בדיקה שהמשתמש הקליד לפחות 3 אותיות
            if (searchTerm.length < 3) {
                setSuggestions([]);
                setShowDropdown(false);
                return;
            }

            setIsLoading(true);
            setError('');

            try {
                let cityNames = [];

                // אם יש לנו את כל הערים בזיכרון - נשתמש בהן
                if (allCities.length > 0) {
                    // סינון לוקלי חכם - מתעלם מרווחים ומקפים
                    cityNames = allCities.filter(cityName => 
                        textContainsSearch(cityName, searchTerm)
                    );
                } else {
                    // אחרת - חיפוש דרך ה-API
                    const response = await fetch(
                        `https://data.gov.il/api/3/action/datastore_search?resource_id=5c78e9fa-c2e2-4771-93ff-7f400a12f7ba&limit=100&q=${encodeURIComponent(searchTerm)}`
                    );
                    
                    if (!response.ok) {
                        throw new Error('שגיאה בחיפוש ערים');
                    }

                    const data = await response.json();
                    
                    if (data.success && data.result && data.result.records) {
                        cityNames = data.result.records
                            .map(record => record.שם_ישוב)
                            .filter(name => name && typeof name === 'string')
                            .filter((name, index, self) => self.indexOf(name) === index)
                            .filter(name => textContainsSearch(name, searchTerm));
                    }
                }

                // מיון התוצאות לפי רלוונטיות
                const normalizedSearch = normalizeText(searchTerm);
                cityNames.sort((a, b) => {
                    const aNormalized = normalizeText(a);
                    const bNormalized = normalizeText(b);
                    
                    // עדיפות ראשונה: ערים שמתחילות במילת החיפוש (אחרי נרמול)
                    const aStartsWith = aNormalized.startsWith(normalizedSearch);
                    const bStartsWith = bNormalized.startsWith(normalizedSearch);
                    
                    if (aStartsWith && !bStartsWith) return -1;
                    if (!aStartsWith && bStartsWith) return 1;
                    
                    // עדיפות שנייה: ערים קצרות יותר (יותר רלוונטיות)
                    const lengthDiff = a.length - b.length;
                    if (lengthDiff !== 0) return lengthDiff;
                    
                    // אחרת מיון אלפביתי
                    return a.localeCompare(b, 'he');
                });

                // הגבלה ל-10 תוצאות
                cityNames = cityNames.slice(0, 10);
                
                if (cityNames.length === 0) {
                    setError('לא נמצאו ערים מתאימות');
                }
                
                setSuggestions(cityNames);
                setShowDropdown(true);
            } catch (err) {
                console.error('Error searching cities:', err);
                setError('שגיאה בחיפוש ערים');
                setSuggestions([]);
            } finally {
                setIsLoading(false);
            }
        };

        const debounceTimer = setTimeout(searchCities, 300);
        return () => clearTimeout(debounceTimer);
    }, [searchTerm, allCities]);

    const handleSelectCity = (city) => {
        if (!selectedLocations.includes(city)) {
            onChange([...selectedLocations, city]);
        }
        setSearchTerm('');
        setSuggestions([]);
        setShowDropdown(false);
    };

    const handleRemoveLocation = (location) => {
        onChange(selectedLocations.filter(loc => loc !== location));
    };

    const handleToggleRegion = (region, isChecked) => {
        if (isChecked) {
            if (!selectedLocations.includes(region)) {
                onChange([...selectedLocations, region]);
            }
        } else {
            onChange(selectedLocations.filter(loc => loc !== region));
        }
    };

    return (
        <div className="space-y-4">
            {/* חיפוש ערים - עכשיו ראשון */}
            <div dir="rtl">
                <Label className="text-sm font-bold text-slate-800 mb-2 block flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-600" />
                    חיפוש עיר ספציפית
                </Label>
                <p className="text-xs text-slate-500 mb-3">
                    הקלד שם עיר כדי להוסיף אותה לרשימת המיקומים
                </p>
                <div className="relative">
                    <div className="relative">
                        <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <Input
                            ref={inputRef}
                            placeholder="הקלד שם עיר (לדוגמה: ירושלים, בני ברק...)"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                            className="pr-10 h-12 text-lg bg-white border-slate-200 focus:border-teal-500 focus:ring-teal-500"
                        />
                        {isLoading && (
                            <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 animate-spin text-teal-600" />
                        )}
                    </div>

                    {/* Dropdown עם תוצאות */}
                    {showDropdown && (suggestions.length > 0 || error) && (
                        <div 
                            ref={dropdownRef}
                            className="absolute z-10 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto custom-scrollbar"
                        >
                            {error && (
                                <div className="p-4 text-sm text-slate-500 text-center bg-slate-50">
                                    {error}
                                </div>
                            )}
                            {suggestions.map((city, index) => {
                                const isSelected = selectedLocations.includes(city);
                                return (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => handleSelectCity(city)}
                                        className={`
                                            w-full text-right px-4 py-3 transition-colors border-b last:border-b-0 flex items-center gap-3
                                            ${isSelected ? 'bg-slate-50 opacity-50 cursor-not-allowed' : 'hover:bg-teal-50 cursor-pointer'}
                                        `}
                                        disabled={isSelected}
                                    >
                                        <div className={`p-1.5 rounded-full ${isSelected ? 'bg-slate-200' : 'bg-teal-100'}`}>
                                            <MapPin className={`w-4 h-4 ${isSelected ? 'text-slate-500' : 'text-teal-600'}`} />
                                        </div>
                                        <span className={`font-medium ${isSelected ? 'text-slate-500' : 'text-slate-800'}`}>
                                            {city}
                                        </span>
                                        {isSelected && (
                                            <span className="mr-auto text-xs font-bold text-teal-600 bg-teal-50 px-2 py-1 rounded-full">כבר נבחר</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* בחירת אזורים - עכשיו שני */}
            <div dir="rtl">
                <Label className="text-sm font-bold text-slate-800 mb-2 block flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-600" />
                    אזורי פעילות כלליים
                </Label>
                <p className="text-xs text-slate-500 mb-3">
                    מתאים לנותני שירות שפועלים באזור רחב ולא בעיר ספציפית
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {REGIONS.map(region => {
                        const isSelected = selectedLocations.includes(region);
                        return (
                            <label 
                                key={region} 
                                className={`
                                    flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden
                                    ${isSelected 
                                        ? 'bg-teal-50 border-teal-500 shadow-sm' 
                                        : 'bg-white border-slate-200 hover:border-teal-300 hover:bg-slate-50'
                                    }
                                `}
                            >
                                <Checkbox 
                                    id={`region-${region}`}
                                    checked={isSelected}
                                    onCheckedChange={(checked) => handleToggleRegion(region, checked)}
                                    className={`data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-600 ${isSelected ? 'border-teal-600' : 'border-slate-300'}`}
                                />
                                <span className={`text-sm font-medium ${isSelected ? 'text-teal-900' : 'text-slate-700'}`}>
                                    {region}
                                </span>
                                {region === 'ארצי' && (
                                    <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full mr-auto">
                                        אונליין
                                    </span>
                                )}
                            </label>
                        );
                    })}
                </div>
            </div>

            {/* הצגת מיקומים שנבחרו */}
            {selectedLocations.length > 0 && (
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mt-4" dir="rtl">
                    <Label className="text-sm font-bold text-slate-800 mb-3 block flex items-center gap-2">
                        <Checkbox checked disabled className="w-4 h-4 opacity-50" />
                        מיקומים שנבחרו ({selectedLocations.length})
                    </Label>
                    <div className="flex flex-wrap gap-2">
                        {selectedLocations.map((location, index) => {
                            const isRegion = REGIONS.includes(location);
                            return (
                                <Badge 
                                    key={index} 
                                    variant="outline"
                                    className={`
                                        pl-1 pr-3 py-1.5 text-sm font-medium rounded-lg flex items-center gap-2 transition-all
                                        ${isRegion 
                                            ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100' 
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                        }
                                    `}
                                >
                                    {isRegion ? <MapPin className="w-3 h-3 opacity-50" /> : <MapPin className="w-3 h-3 text-slate-400" />}
                                    {location}
                                    <button 
                                        type="button"
                                        onClick={() => handleRemoveLocation(location)}
                                        className={`
                                            w-5 h-5 rounded-full flex items-center justify-center mr-1 transition-colors
                                            ${isRegion 
                                                ? 'hover:bg-teal-200 text-teal-600' 
                                                : 'hover:bg-slate-200 text-slate-500'
                                            }
                                        `}
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </Badge>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}