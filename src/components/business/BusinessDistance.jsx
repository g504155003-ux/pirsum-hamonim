import React, { useState, useEffect } from 'react';
import { Navigation, Locate, Loader2 } from 'lucide-react';

const haversineKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const cacheGet = (key) => {
    try { const v = JSON.parse(localStorage.getItem('geo_dist_' + key) || 'null'); return v; } catch { return null; }
};
const cacheSet = (key, val) => {
    try { localStorage.setItem('geo_dist_' + key, JSON.stringify(val)); } catch {}
};

const geocode = async (address) => {
    const cached = cacheGet('addr_' + address);
    if (cached) return cached;
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&countrycodes=il`);
    const data = await res.json().catch(() => []);
    if (data && data.length > 0) {
        const coords = { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
        cacheSet('addr_' + address, coords);
        return coords;
    }
    return null;
};

const drivingDistanceKm = async (lat1, lon1, lat2, lon2) => {
    try {
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=false`);
        const data = await res.json();
        if (data && data.routes && data.routes.length > 0) {
            return data.routes[0].distance / 1000;
        }
    } catch {}
    return null;
};

export default function BusinessDistance({ addresses, locations }) {
    const [geoStatus, setGeoStatus] = useState('idle');
    const [userCoords, setUserCoords] = useState(null);
    const [distances, setDistances] = useState([]);
    const [computing, setComputing] = useState(false);

    const addrList = (addresses && addresses.length > 0)
        ? addresses.map(a => ({ key: `${a.address}, ${a.city}`, label: a.city }))
        : (locations && locations.length > 0 ? locations.map(l => ({ key: l, label: l })) : []);

    useEffect(() => {
        if (!navigator.geolocation || addrList.length === 0) return;
        setGeoStatus('loading');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
                setGeoStatus('done');
            },
            (err) => {
                setGeoStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable');
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
        );
    }, []);

    useEffect(() => {
        if (!userCoords || addrList.length === 0) return;
        let cancelled = false;
        setComputing(true);
        (async () => {
            const results = [];
            for (const addr of addrList) {
                const coords = await geocode(addr.key);
                if (cancelled) return;
                let km = null, driving = false;
                if (coords) {
                    const d = await drivingDistanceKm(userCoords.lat, userCoords.lon, coords.lat, coords.lon);
                    if (cancelled) return;
                    if (d != null) { km = d; driving = true; }
                    else { km = haversineKm(userCoords.lat, userCoords.lon, coords.lat, coords.lon); }
                }
                results.push({ ...addr, km, driving });
            }
            if (!cancelled) { setDistances(results); setComputing(false); }
        })();
        return () => { cancelled = true; };
    }, [userCoords]);

    if (addrList.length === 0) return null;

    if (geoStatus === 'denied' || geoStatus === 'unavailable') {
        return (
            <div className="flex items-center gap-2 text-sm text-slate-500 bg-slate-50 rounded-lg px-3 py-2.5 border border-slate-100">
                <Locate className="w-4 h-4 flex-shrink-0" />
                <span>הפעל שירותי מיקום כדי לראות את המרחק אל העסק</span>
            </div>
        );
    }

    if (geoStatus === 'loading') {
        return (
            <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>מאתר את מיקומך...</span>
            </div>
        );
    }

    const showItems = computing && distances.length === 0 ? addrList.map(a => ({ ...a, km: null })) : distances;
    const multi = addrList.length > 1;

    return (
        <div className="space-y-2">
            {showItems.map((d, i) => (
                <div key={i} className="flex items-center gap-2 bg-teal-50 text-teal-800 rounded-lg px-3 py-2.5 text-sm font-bold border border-teal-100">
                    <Navigation className="w-4 h-4 flex-shrink-0" />
                    {d.km == null && computing ? (
                        <span className="flex items-center gap-2">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            מחשב מרחק{multi ? ` - ${d.label}` : ''}...
                        </span>
                    ) : d.km == null ? (
                        <span>מרחק לא זמין כעת{multi ? ` (${d.label})` : ''}</span>
                    ) : (
                        <span>
                            המרחק שלך מהעסק{multi ? ` (${d.label})` : ''}: {d.km.toFixed(1)} ק"מ
                            {!d.driving && <span className="font-normal text-teal-600 text-xs"> (קו ישר)</span>}
                        </span>
                    )}
                </div>
            ))}
        </div>
    );
}