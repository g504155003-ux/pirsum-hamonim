// Shared utilities for computing driving distance to businesses via OpenStreetMap (Nominatim geocoding + OSRM routing).

const cacheGet = (key) => {
    try { return JSON.parse(localStorage.getItem('bd_' + key) || 'null'); } catch { return null; }
};
const cacheSet = (key, val) => {
    try { localStorage.setItem('bd_' + key, JSON.stringify(val)); } catch {}
};

export const geocodeAddress = async (address) => {
    if (!address) return null;
    const cached = cacheGet('addr_' + address);
    if (cached) return cached;
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&countrycodes=il`);
        const data = await res.json();
        if (data && data.length > 0) {
            const coords = { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
            cacheSet('addr_' + address, coords);
            return coords;
        }
    } catch {}
    return null;
};

// Single driving distance (km) between two points via OSRM route API
export const drivingDistanceKm = async (lat1, lon1, lat2, lon2) => {
    try {
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=false`);
        const data = await res.json();
        if (data && data.routes && data.routes.length > 0) {
            return data.routes[0].distance / 1000;
        }
    } catch {}
    return null;
};

export const getBusinessAddressString = (business) => {
    if (business.addresses && business.addresses.length > 0) {
        const a = business.addresses[0];
        return [a.address, a.city].filter(Boolean).join(', ').trim();
    }
    if (business.locations && business.locations.length > 0) {
        return business.locations[0];
    }
    return null;
};

export const requestUserLocation = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('no_geolocation'));
    navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        (err) => reject(err),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
});

// Geocode many unique addresses with limited concurrency
const geocodeMany = async (addresses, concurrency = 4) => {
    const results = {};
    const queue = [...addresses];
    const workerCount = Math.min(concurrency, addresses.length || 1);
    const workers = Array(workerCount).fill(0).map(async () => {
        while (queue.length > 0) {
            const addr = queue.shift();
            if (results[addr] !== undefined) continue;
            results[addr] = await geocodeAddress(addr);
        }
    });
    await Promise.all(workers);
    return results;
};

// Compute driving distances (km) from user to a list of businesses via OSRM table API.
// Returns a map: businessId -> km. Businesses that fail geocoding/routing are omitted.
export const computeBusinessDistances = async (businesses, userCoords) => {
    if (!userCoords || !businesses || businesses.length === 0) return {};

    const items = businesses
        .map(b => ({ id: b.id, address: getBusinessAddressString(b) }))
        .filter(i => i.address);

    const uniqueAddresses = [...new Set(items.map(i => i.address))];
    const coordsByAddr = await geocodeMany(uniqueAddresses, 4);

    const withCoords = items.filter(i => coordsByAddr[i.address]);
    // Cap to avoid oversized requests / server limits
    const capped = withCoords.slice(0, 100);

    if (capped.length === 0) return {};

    const coordsParam = `${userCoords.lon},${userCoords.lat};${capped
        .map(i => `${coordsByAddr[i.address].lon},${coordsByAddr[i.address].lat}`)
        .join(';')}`;

    const distanceMap = {};
    try {
        const res = await fetch(`https://router.project-osrm.org/table/v1/driving/${coordsParam}?sources=0&annotations=distance`);
        const data = await res.json();
        if (data && data.distances && data.distances[0]) {
            capped.forEach((item, i) => {
                const meters = data.distances[0][i + 1];
                if (meters != null) distanceMap[item.id] = meters / 1000;
            });
        }
    } catch {}
    return distanceMap;
};