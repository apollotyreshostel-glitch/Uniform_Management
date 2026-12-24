// Centralized localStorage persistence adapter (v3 clean state — no legacy dummy data migration)

import { createSeedData } from './seedData';

export const STORAGE_KEY = 'usms_enterprise_state_v3';

// Remove old dummy-data keys from previous versions so clean state loads immediately
function clearLegacyDummyKeys() {
  try {
    window.localStorage.removeItem('usms_enterprise_state_v1');
    window.localStorage.removeItem('usms_enterprise_state_v2');
  } catch {
    // ignore storage errors
  }
}

export function loadState() {
  clearLegacyDummyKeys();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.version === 3 && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
    const seed = createSeedData();
    saveState(seed);
    return seed;
  } catch (err) {
    console.warn('Failed to load state from localStorage, restoring clean Super Admin state:', err);
    return createSeedData();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to persist state to localStorage:', err);
  }
}

export function resetStateToSeed() {
  clearLegacyDummyKeys();
  const seed = createSeedData();
  saveState(seed);
  return seed;
}
