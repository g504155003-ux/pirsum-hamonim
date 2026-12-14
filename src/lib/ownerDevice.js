import { recordOwnerIdentity } from '@/functions/recordOwnerIdentity';

const KEY = 'owned_business_ids';

export function getOwnedBusinessIds() {
    try {
        const stored = JSON.parse(localStorage.getItem(KEY) || '[]');
        return Array.isArray(stored) ? stored : [];
    } catch (_) {
        return [];
    }
}

export async function getFingerprint() {
    try {
        const FingerprintJS = await import('@fingerprintjs/fingerprintjs');
        const fp = await FingerprintJS.load();
        return (await fp.get()).visitorId;
    } catch (_) {
        return null;
    }
}

// called when an owner is in the personal area: marks this browser and saves it on the server
export async function rememberOwnerDevice(userEmail, businessIds) {
    if (!userEmail || !businessIds.length) return;
    try {
        const ids = [...new Set([...getOwnedBusinessIds(), ...businessIds])];
        localStorage.setItem(KEY, JSON.stringify(ids));
    } catch (_) {}

    const sessionKey = `owner_device_saved_${userEmail}_${businessIds.length}`;
    try {
        if (sessionStorage.getItem(sessionKey)) return;
    } catch (_) {}
    try {
        await recordOwnerIdentity({ fingerprint: await getFingerprint() });
        sessionStorage.setItem(sessionKey, '1');
    } catch (_) {
        // not critical — will be retried on the next visit
    }
}
