import type { ArtSettings } from "../types";

export function loadStored(key: string | null): Partial<ArtSettings> | null {
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Partial<ArtSettings>) : null;
  } catch {
    return null;
  }
}

export function saveStored(key: string | null, value: ArtSettings): void {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the panel works without remembering.
  }
}
