import React, { useState, useEffect } from 'react';
import { Navigation, Locate, Loader2 } from 'lucide-react';
import { geocodeAddress, drivingDistanceKm } from '@/lib/businessDistance';

export default function BusinessDistance({ addresses, locations }) {
    const [geoStatus, setGeoStatus] = useState('idle');
    const [userCoords, setUserCoords] = useState(null);
    const [distances, setDistances] = useState([]);
    const [computing, setComputing] = useState(false);

    const addrList = (addresses && addresses.length > 0)
        ? addresses.map(a => ({ key: `${a.address}, ${a.city}`, label: a.city }))
        : (locations && locations.length > 0 ? locations.map(l => ({ key: l, label: l })) : []);

    const requestLocation = () => {
        if (!navigator.geolocation || addrList.length === 0) {
            setGeoStatus('unavailable');
            return;
        }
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
    };

    // Compute distances once we have user coordinates
    useEffect(() => {
        if (!userCoords || addrList.length === 0) return;
        let cancelled = false;
        setComputing(true);
        (async () => {
            const results = [];
            for (const addr of addrList) {
                const coords = await geocodeAddress(addr.key);
                if (cancelled) return;
                let km = null;
                if (coords) {
                    const d = await drivingDistanceKm(userCoords.lat, userCoords.lon, coords.lat, coords.lon);
                    if (cancelled) return;
                    if (d != null) km = d;
                }
                results.push({ ...addr, km });
            }
            if (!cancelled) { setDistances(results); setComputing(false); }
        })();
        return () => { cancelled = true; };
    }, [userCoords]);

    if (addrList.length === 0) return null;

    // Initial state: show a button to start the distance-finding process
    if (geoStatus === 'idle') {
        return (
            <button
                onClick={requestLocation}
                className="flex items-center gap-2 bg-teal-50 hover:bg-teal-100 text-teal-700 hover:text-teal-800 rounded-lg px-4 py-2.5 text-sm font-bold border border-teal-200 transition-colors w-full sm:w-auto"
            >
                <Locate className="w-4 h-4 flex-shrink-0" />
                איתור המרחק שלך מבית העסק
            </button>
        );
    }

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
                        </span>
                    )}
                </div>
            ))}
        </div>
    );
}