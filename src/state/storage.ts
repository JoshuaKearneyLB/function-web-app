import { emptyDinner } from '../model/ops';
import type { AppData } from '../model/types';
import { makeEnvelope, validateEnvelope } from '../model/validate';

export const STORAGE_KEY = 'dinner-seating:v1';
export const CORRUPT_KEY_PREFIX = 'dinner-seating:unreadable:';

export interface LoadResult {
  data: AppData;
  /** shown persistently to the user if something went wrong */
  warning: string | null;
}

function getStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadData(storage: Storage | null = getStorage()): LoadResult {
  if (!storage) {
    return {
      data: emptyDinner(),
      warning: 'This browser is blocking local storage. Nothing you enter will be saved. Use a normal (not private) browser window.',
    };
  }
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { data: emptyDinner(), warning: 'Browser storage could not be read. Changes may not be saved.' };
  }
  if (raw === null) return { data: emptyDinner(), warning: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const result = validateEnvelope(parsed);
  if (result.ok) return { data: result.data, warning: null };
  // Keep the unreadable copy so it is not silently destroyed.
  let kept = false;
  try {
    storage.setItem(CORRUPT_KEY_PREFIX + new Date().toISOString(), raw);
    kept = true;
  } catch {
    /* ignore */
  }
  return {
    data: emptyDinner(),
    warning: `Saved data in this browser could not be read, so the app started with an empty dinner.${
      kept ? ' The unreadable copy was kept in browser storage.' : ''
    } If you have a backup file, import it from the ⋮ menu.`,
  };
}

/** Returns an error message on failure, or null when the data was saved. */
export function saveData(data: AppData, storage: Storage | null = getStorage()): string | null {
  if (!storage) return 'Not saved: this browser is blocking local storage.';
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(makeEnvelope(data)));
    return null;
  } catch (e) {
    const quota = e instanceof DOMException && /quota/i.test(e.name + e.message);
    return quota
      ? 'Not saved: browser storage is full. Export a backup now.'
      : 'Not saved: browser storage is unavailable. Export a backup now.';
  }
}

export function exportJson(data: AppData): string {
  return JSON.stringify(makeEnvelope(data), null, 2);
}

export function parseBackup(text: string): { ok: true; data: AppData } | { ok: false; errors: string[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'] };
  }
  return validateEnvelope(parsed);
}
