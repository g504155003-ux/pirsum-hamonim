import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Loader2, MapPin } from 'lucide-react';

// פונקציה לנרמול טקסט - הסרת רווחים, מקפים ותווים מיוחדים (זהה לחיפוש ערים)
const normalizeText = (text) => {
    if (!text) return '';
    return text.toLowerCase()
        .replace(/\s+/g, '')  // הסרת כל הרווחים
        .replace(/-/g, '')    // הסרת מקפים
        .replace(/'/g, '')    // הסרת גרשיים
        .replace(/"/g, '');   // הסרת גרשיים כפולים
};

// פונקציה לבדיקה אם רחוב תואם לחיפוש (זהה לחיפוש ערים)
const streetMatchesSearch = (streetName, searchTerm) => {
    const normalizedStreet = normalizeText(streetName);
    const normalizedSearch = normalizeText(searchTerm);
    return normalizedStreet.includes(normalizedSearch);
};

export default function StreetAutocomplete({ cityName, value, onChange, placeholder = "הקלד לפחות 3 אותיות משם הרחוב..." }) {
    const [searchTerm, setSearchTerm] = useState(value || '');
    const [suggestions, setSuggestions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const [error, setError] = useState('');
    const [allStreets, setAllStreets] = useState([]);
    const dropdownRef = useRef(null);
    const inputRef = useRef(null);

    // עדכון searchTerm כשה-value משתנה מבחוץ
    useEffect(() => {
        setSearchTerm(value || '');
    }, [value]);

    // טעינת כל הרחובות של העיר פעם אחת
    useEffect(() => {
        const fetchAllStreets = async () => {
            if (!cityName) {
                setAllStreets([]);
                return;
            }

            try {
                // מבקש את כל הרחובות של העיר (עד 5000)
                const response = await fetch(
                    `https://data.gov.il/api/3/action/datastore_search?resource_id=9ad3862c-8391-4b2f-84a4-2d4c68625f4b&limit=5000&filters={"שם_ישוב":"${encodeURIComponent(cityName)}"}`
                );
                
                if (!response.ok) {
                    throw new Error('שגיאה בטעינת רשימת הרחובות');
                }

                const data = await response.json();
                
                if (data.success && data.result && data.result.records) {
                    // שמירת כל שמות הרחובות הייחודיים
                    const streetNames = data.result.records
                        .map(record => record.שם_רחוב)
                        .filter(name => name && typeof name === 'string' && name.trim() !== '')
                        .filter((name, index, self) => self.indexOf(name) === index) // הסרת כפילויות
                        .sort((a, b) => a.localeCompare(b, 'he'));
                    
                    setAllStreets(streetNames);
                }
            } catch (err) {
                console.error('Error fetching streets:', err);
                setAllStreets([]);
            }
        };

        fetchAllStreets();
    }, [cityName]);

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

    // סינון רחובות לפי חיפוש
    useEffect(() => {
        const searchStreets = () => {
            // בדיקה שהמשתמש הקליד לפחות 3 אותיות
            if (searchTerm.length < 3) {
                setSuggestions([]);
                setShowDropdown(false);
                return;
            }

            if (!cityName) {
                setError('בחר תחילה עיר');
                setSuggestions([]);
                setShowDropdown(false);
                return;
            }

            setIsLoading(true);
            setError('');

            try {
                // סינון לוקלי חכם - מתעלם מרווחים ומקפים (זהה לחיפוש ערים)
                const filteredStreets = allStreets.filter(streetName => 
                    streetMatchesSearch(streetName, searchTerm)
                );

                // מיון התוצאות לפי רלוונטיות
                const normalizedSearch = normalizeText(searchTerm);
                filteredStreets.sort((a, b) => {
                    const aNormalized = normalizeText(a);
                    const bNormalized = normalizeText(b);
                    
                    // עדיפות ראשונה: רחובות שמתחילים במילת החיפוש (אחרי נרמול)
                    const aStartsWith = aNormalized.startsWith(normalizedSearch);
                    const bStartsWith = bNormalized.startsWith(normalizedSearch);
                    
                    if (aStartsWith && !bStartsWith) return -1;
                    if (!aStartsWith && bStartsWith) return 1;
                    
                    // עדיפות שנייה: רחובות קצרים יותר (יותר רלוונטיות)
                    const lengthDiff = a.length - b.length;
                    if (lengthDiff !== 0) return lengthDiff;
                    
                    // אחרת מיון אלפביתי
                    return a.localeCompare(b, 'he');
                });

                // הגבלה ל-15 תוצאות
                const limitedResults = filteredStreets.slice(0, 15);
                
                if (limitedResults.length === 0) {
                    setError('לא נמצאו רחובות מתאימים');
                }
                
                setSuggestions(limitedResults);
                setShowDropdown(true);
            } catch (err) {
                console.error('Error searching streets:', err);
                setError('שגיאה בחיפוש רחובות');
                setSuggestions([]);
            } finally {
                setIsLoading(false);
            }
        };

        const debounceTimer = setTimeout(searchStreets, 300);
        return () => clearTimeout(debounceTimer);
    }, [searchTerm, allStreets, cityName]);

    const handleSelectStreet = (street) => {
        setSearchTerm(street);
        onChange(street);
        setSuggestions([]);
        setShowDropdown(false);
    };

    const handleInputChange = (e) => {
        const newValue = e.target.value;
        setSearchTerm(newValue);
        onChange(newValue);
    };

    return (
        <div className="relative">
            <div className="relative">
                <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                    ref={inputRef}
                    placeholder={placeholder}
                    value={searchTerm}
                    onChange={handleInputChange}
                    onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                    className="pr-10"
                    disabled={!cityName}
                />
                {isLoading && (
                    <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-purple-600" />
                )}
            </div>

            {/* Dropdown עם תוצאות */}
            {showDropdown && (suggestions.length > 0 || error) && (
                <div 
                    ref={dropdownRef}
                    className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto"
                >
                    {error && (
                        <div className="p-3 text-sm text-gray-500 text-center">
                            {error}
                        </div>
                    )}
                    {suggestions.map((street, index) => (
                        <button
                            key={index}
                            type="button"
                            onClick={() => handleSelectStreet(street)}
                            className="w-full text-right px-4 py-2 hover:bg-purple-50 transition-colors border-b last:border-b-0 flex items-center gap-2"
                        >
                            <MapPin className="w-4 h-4 text-purple-600 flex-shrink-0" />
                            <span className="text-gray-800">{street}</span>
                        </button>
                    ))}
                </div>
            )}

            <p className="text-xs text-gray-500 mt-1">
                💡 הקלד לפחות 3 אותיות. החיפוש מתעלם מרווחים (למשל: "מור" ימצא "האדמור").
            </p>
        </div>
    );
}