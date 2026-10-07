import { useEffect, useSyncExternalStore } from 'react';
import { base44 } from '@/api/base44Client';

// Module-level cache + batched fetch: all mounted cards register interest,
// a single debounced backend call fetches counts for every requested business.
const cache = new Map(); // businessId -> number
const listeners = new Set();
let pending = new Set();
let timer = null;

function emit() {
  for (const l of listeners) l();
}

async function fetchBatch(ids) {
  try {
    const res = await base44.functions.invoke('getFavoriteCountsBatch', { business_ids: ids });
    const counts = res?.counts || {};
    for (const id of ids) {
      cache.set(id, counts[id] ?? 0);
    }
    emit();
  } catch (e) {
    // leave cache as-is on error
  }
}

function scheduleFetch() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    const ids = Array.from(pending);
    pending = new Set();
    if (ids.length) fetchBatch(ids);
  }, 80);
}

export function useFavoriteCount(businessId) {
  const subscribe = (cb) => {
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  };
  const getSnapshot = () => cache.get(businessId);
  const count = useSyncExternalStore(subscribe, getSnapshot, () => undefined);

  useEffect(() => {
    if (!businessId) return;
    if (!cache.has(businessId)) {
      pending.add(businessId);
      scheduleFetch();
    }
  }, [businessId]);

  return count;
}

// Optimistic local adjustment when the current user toggles a favorite.
export function bumpFavoriteCount(businessId, delta) {
  if (!businessId) return;
  const cur = cache.get(businessId) ?? 0;
  cache.set(businessId, Math.max(0, cur + delta));
  emit();
}

// Background refetch (keeps current value visible until the server responds).
export function invalidateFavoriteCount(businessId) {
  if (!businessId) return;
  pending.add(businessId);
  scheduleFetch();
}