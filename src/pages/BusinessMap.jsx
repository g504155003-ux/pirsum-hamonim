import { coverOf } from '@/lib/topicCovers';
import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { MapPin, Filter, X, ArrowLeft, Building2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icons for Leaflet in Vite/React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom teal marker
const tealIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

// Geocode cache to avoid repeated lookups
const geocodeCache = {};

async function geocodeAddress(address) {
    if (geocodeCache[address]) return geocodeCache[address];
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', ישראל')}&limit=1`,
            { headers: { 'Accept-Language': 'he' } }
        );
        const data = await res.json();
        if (data && data[0]) {
            const coords = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
            geocodeCache[address] = coords;
            return coords;
        }
    } catch (e) {}
    return null;
}

function getAddressString(business) {
    if (business.addresses && business.addresses.length > 0) {
        const a = business.addresses[0];
        return `${a.address || ''} ${a.city || ''}`.trim();
    }
    if (business.locations && business.locations.length > 0) {
        return business.locations[0];
    }
    return null;
}

export default function BusinessMap() {
    const [businesses, setBusinesses] = useState([]);
    const [markers, setMarkers] = useState([]); // [{business, lat, lng}]
    const [isLoading, setIsLoading] = useState(true);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [showFilter, setShowFilter] = useState(false);
    const [geocodingProgress, setGeocodingProgress] = useState(0);

    useEffect(() => {
        const load = async () => {
            try {
                const all = await base44.entities.Business.filter({ is_active: true }, undefined, 500);
                setBusinesses(all);

                // Collect all categories
                const catSet = new Set();
                all.forEach(b => (b.categories || []).forEach(c => c && catSet.add(c.trim())));
                setAllCategories(Array.from(catSet).sort());

                // Geocode businesses that have addresses
                const toGeocode = all.filter(b => getAddressString(b));
                const results = [];
                let done = 0;

                // Process in batches of 5 to respect Nominatim rate limits
                for (let i = 0; i < toGeocode.length; i += 5) {
                    const batch = toGeocode.slice(i, i + 5);
                    const batchResults = await Promise.all(
                        batch.map(async (b) => {
                            const addr = getAddressString(b);
                            const coords = await geocodeAddress(addr);
                            return coords ? { business: b, ...coords } : null;
                        })
                    );
                    batchResults.filter(Boolean).forEach(r => results.push(r));
                    done += batch.length;
                    setGeocodingProgress(Math.round((done / toGeocode.length) * 100));
                    // Small delay to respect Nominatim rate limit (1 req/sec)
                    if (i + 5 < toGeocode.length) await new Promise(r => setTimeout(r, 1000));
                }

                setMarkers(results);
            } catch (e) {
                console.error(e);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    const filteredMarkers = useMemo(() => {
        if (selectedCategories.length === 0) return markers;
        return markers.filter(m =>
            (m.business.categories || []).some(c => selectedCategories.includes(c))
        );
    }, [markers, selectedCategories]);

    const toggleCategory = (cat) => {
        setSelectedCategories(prev =>
            prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
        );
    };

    return (
        <div dir="rtl" className="min-h-screen bg-[#F8F9FA] flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-4 py-4 shadow-sm">
                <div className="container mx-auto flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                        <div className="bg-teal-50 p-2.5 rounded-xl border border-teal-100">
                            <MapPin className="w-5 h-5 text-teal-600" />
                        </div>
                        <div>
                            <h1 className="text-xl font-black text-slate-900">עסקים במפה</h1>
                            <p className="text-xs text-slate-500">
                                {isLoading
                                    ? geocodingProgress > 0
                                        ? `טוען... ${geocodingProgress}%`
                                        : 'טוען עסקים...'
                                    : `${filteredMarkers.length} עסקים על המפה`}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowFilter(v => !v)}
                            className={`gap-2 ${selectedCategories.length > 0 ? 'border-teal-500 text-teal-600 bg-teal-50' : ''}`}
                        >
                            <Filter className="w-4 h-4" />
                            סינון
                            {selectedCategories.length > 0 && (
                                <Badge className="bg-teal-600 text-white text-xs px-1.5 py-0 h-5">
                                    {selectedCategories.length}
                                </Badge>
                            )}
                        </Button>
                        {selectedCategories.length > 0 && (
                            <Button variant="ghost" size="sm" onClick={() => setSelectedCategories([])} className="gap-1 text-slate-500">
                                <X className="w-3.5 h-3.5" />
                                נקה
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filter Panel */}
                {showFilter && (
                    <div className="container mx-auto mt-4 pt-4 border-t border-slate-100">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">סנן לפי קטגוריה</p>
                        <div className="flex max-h-[38vh] flex-wrap gap-2 overflow-y-auto overscroll-contain pb-2 md:max-h-none">
                            {allCategories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => toggleCategory(cat)}
                                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
                                        selectedCategories.includes(cat)
                                            ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300 hover:text-teal-600'
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Map */}
            <div className="flex-1 relative" style={{ minHeight: 'calc(100vh - 120px)' }}>
                {isLoading && markers.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white z-10 gap-4">
                        <div className="w-16 h-16 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
                        <p className="text-slate-500 font-medium">
                            {geocodingProgress > 0 ? `ממיר כתובות למיקומים... ${geocodingProgress}%` : 'טוען עסקים...'}
                        </p>
                    </div>
                ) : (
                    <MapContainer
                        center={[31.7683, 35.2137]}
                        zoom={8}
                        style={{ height: '100%', width: '100%' }}
                        className="z-0"
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {filteredMarkers.map(({ business, lat, lng }) => (
                            <Marker key={business.id} position={[lat, lng]} icon={tealIcon}>
                                <Popup maxWidth={240} className="business-popup">
                                    <div dir="rtl" className="text-right p-1">
                                        {coverOf(business) && (
                                            <img
                                                src={coverOf(business)}
                                                alt={business.name}
                                                className="w-full h-24 object-cover rounded-lg mb-2"
                                            />
                                        )}
                                        <h3 className="font-bold text-slate-900 text-sm mb-1">{business.name}</h3>
                                        {business.main_category && (
                                            <span className="inline-block bg-teal-50 text-teal-700 text-xs px-2 py-0.5 rounded-full mb-2">
                                                {business.main_category || business.categories?.[0]}
                                            </span>
                                        )}
                                        {business.description && (
                                            <p className="text-xs text-slate-500 mb-2 line-clamp-2">{business.description}</p>
                                        )}
                                        <a
                                            href={createBusinessUrl(business.id, business.name)}
                                            className="flex items-center justify-center gap-1.5 w-full bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors"
                                        >
                                            לכרטיס העסק
                                            <ArrowLeft className="w-3 h-3" />
                                        </a>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                )}

                {/* Loading overlay while geocoding but map is visible */}
                {isLoading && markers.length > 0 && (
                    <div className="absolute bottom-4 right-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-xl px-4 py-2 shadow-lg border border-slate-100 flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
                        <span className="text-sm text-slate-600 font-medium">טוען עסקים נוספים... {geocodingProgress}%</span>
                    </div>
                )}

                {/* No results */}
                {!isLoading && filteredMarkers.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[500]">
                        <div className="bg-white/95 rounded-2xl p-6 shadow-lg text-center max-w-xs">
                            <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                            <p className="font-bold text-slate-700">לא נמצאו עסקים</p>
                            <p className="text-sm text-slate-400 mt-1">נסה לשנות את הסינון</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}